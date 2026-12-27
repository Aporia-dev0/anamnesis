// Quiz spielen (viele Fragetypen, Designs, Zeitlimit) und Live-Auswertung (getrennt einbaubar)
let pollTimer = null;
const stopPoll = () => clearInterval(pollTimer);
const gName = () => { try { return sessionStorage.getItem("anamnesis_guestname") || ""; } catch { return ""; } };
const setGName = n => { try { sessionStorage.setItem("anamnesis_guestname", n); } catch {} };
const guestId = () => {
  try {
    let g = localStorage.getItem("anamnesis_guest");
    if (!g) { g = "g" + crypto.randomUUID().replace(/-/g, ""); localStorage.setItem("anamnesis_guest", g); }
    return g;
  } catch { return "g" + Math.random().toString(36).slice(2, 12) + Date.now(); }
};
const LETTERS = "ABCDEF", SHAPES = ["▲", "◆", "●", "■", "★", "✚"];
const isHttps = u => /^https:\/\//.test(u || "");

function quizPlay(slug, opt = {}) {
  const box = h("div", "quiz q-standard", h("p", "muted", "Lädt …"));
  box.dataset.radar = "Quiz";
  let data, S = {}, qs = [], i = 0, score = 0;
  const look = () => opt.look || S.look || "standard";
  const send = async (q, choice, answer) => {
    const { data: r, error } = await db.rpc("submit_answer", { p_question: q.id, p_choice: choice, p_guest: window.ME ? null : guestId(), p_name: window.ME ? null : gName(), p_answer: answer });
    if (error) throw error;
    announce(r);
    return r;
  };
  const begin = () => { qs = S.shuffleQ ? shuffle(data.questions.slice()) : data.questions.slice(); i = 0; score = 0; ask(); };

  const builders = {
    choice(q, finish) {
      const opts = h("div", "opts q-opts" + (q.kind === "tf" ? " tf" : ""));
      let order = q.options.map((t, k) => ({ t, k }));
      if (S.shuffleA && q.kind === "single") order = shuffle(order);
      const mark = (r, k) => [...opts.children].forEach(b => { const bk = +b.dataset.k; b.classList.add(bk === r.correct ? "right" : bk === k ? "wrong" : "dim"); });
      order.forEach(({ t, k }, pos) => { const b = btn(t, () => finish(k, null, r => mark(r, k)), "opt"); b.dataset.letter = LETTERS[pos]; b.dataset.shape = SHAPES[pos]; b.dataset.k = k; opts.append(b); });
      return { el: opts, onTimeout: () => finish(-1, null, r => mark(r, -1)) };
    },
    multi(q, finish) {
      const sel = new Set(), opts = h("div", "opts q-opts");
      q.options.forEach((t, k) => { const b = btn(t, () => { sel.has(k) ? sel.delete(k) : sel.add(k); b.classList.toggle("sel", sel.has(k)); }, "opt tog"); b.dataset.letter = LETTERS[k]; b.dataset.shape = SHAPES[k]; b.dataset.k = k; opts.append(b); });
      const mark = r => [...opts.children].forEach(b => { const k = +b.dataset.k, good = (r.solution || []).includes(k); b.classList.remove("sel"); b.classList.add(good ? (sel.has(k) ? "right" : "miss") : sel.has(k) ? "wrong" : "dim"); });
      const go = () => finish(0, [...sel].sort(), mark);
      return { el: h("div", "", h("p", "muted", "Mehrere Antworten können richtig sein."), opts, btn("Antworten prüfen", go)), onTimeout: go };
    },
    order(q, finish) {
      let items = q.options.slice();
      const list = h("ol", "qorder"), paint = () => list.replaceChildren(...items.map((t, k) => h("li", "", h("span", "", t),
        btn("↑", () => { if (k > 0) { [items[k - 1], items[k]] = [items[k], items[k - 1]]; paint(); } }, "ghost sm"), btn("↓", () => { if (k < items.length - 1) { [items[k + 1], items[k]] = [items[k], items[k + 1]]; paint(); } }, "ghost sm"))));
      paint();
      const mark = r => { const sol = r.solution || []; [...list.children].forEach((li, k) => li.classList.add(items[k] === sol[k] ? "ok" : "bad")); if (!r.right) list.after(h("p", "qmsg", "Richtige Reihenfolge:"), h("ol", "qsol", ...sol.map(t => h("li", "", t)))); };
      const go = () => finish(0, items, mark);
      return { el: h("div", "", h("p", "muted", "Bringe die Einträge mit den Pfeilen in die richtige Reihenfolge."), list, btn("Reihenfolge prüfen", go)), onTimeout: go };
    },
    match(q, finish) {
      const rows = q.options.map(t => { const s = h("select"), o = h("option", "", "— wählen —"); o.value = ""; s.append(o); (q.rights || []).forEach(r => { const x = h("option", "", r); x.value = r; s.append(x); }); return { t, s, row: h("div", "qmatch", h("span", "", t), s) }; });
      const mark = r => rows.forEach((x, k) => { const ok = x.s.value === (r.solution || [])[k]; x.row.classList.add(ok ? "ok" : "bad"); if (!ok) x.row.append(h("small", "qmsg", "richtig: " + (r.solution || [])[k])); });
      const go = () => finish(0, rows.map(x => x.s.value), mark);
      return { el: h("div", "", ...rows.map(x => x.row), btn("Zuordnung prüfen", go)), onTimeout: go };
    },
    free(q, finish, numeric) {
      const inp = h("input"); inp.type = numeric ? "number" : "text"; if (numeric) inp.step = "any"; inp.placeholder = numeric ? "Zahl eingeben" : "Antwort eingeben"; inp.autocomplete = "off";
      const mark = r => { if (!r.right) inp.after(h("p", "qmsg", "Richtig wäre: " + r.solution + (q.unit ? " " + q.unit : ""))); };
      const val = () => numeric ? (inp.value === "" ? null : Number(inp.value)) : inp.value;
      const go = () => { if (inp.value === "" && !done()) return; finish(0, val(), mark); };
      let flag = false; const done = () => flag; inp.onkeydown = e => { if (e.key === "Enter") go(); };
      return { el: h("div", "qfree", inp, ...(q.unit ? [h("span", "muted", q.unit)] : []), btn("Prüfen", go)), onTimeout: () => { flag = true; finish(0, val(), mark); } };
    }
  };

  const ask = () => {
    if (i >= qs.length) return end();
    const q = qs[i];
    box.className = "quiz q-" + look() + " k-" + q.kind;
    let finished = false, stopTimer = () => {};
    const body = h("div", "qbody"), fb = h("div", "qfb");
    const finish = async (choice, answer, mark) => {
      if (finished) return;
      finished = true; stopTimer();
      body.querySelectorAll("button,input,select").forEach(e => e.disabled = true);
      let r;
      try { r = await send(q, choice, answer); } catch (e) { return fb.replaceChildren(h("p", "qmsg bad", "Fehler: " + (e.message || e)), btn("Weiter →", () => { i++; ask(); })); }
      if (r.right) score++;
      mark(r);
      fb.replaceChildren(h("p", "qmsg " + (r.right ? "ok" : "bad"), choice === -1 ? "Zeit abgelaufen." : r.right ? "Richtig!" : "Leider falsch."),
        ...(S.explain !== false && r.explanation ? [h("p", "qexp", r.explanation)] : []), btn(i === qs.length - 1 ? "Ergebnis" : "Weiter →", () => { i++; ask(); }));
      fb.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    const b = q.kind === "multi" ? builders.multi(q, finish) : q.kind === "order" ? builders.order(q, finish) : q.kind === "match" ? builders.match(q, finish)
      : q.kind === "free" ? builders.free(q, finish, false) : q.kind === "number" ? builders.free(q, finish, true) : builders.choice(q, finish);
    body.append(...(isHttps(q.image) ? [Object.assign(h("img", "qimg"), { src: q.image, alt: "" })] : []), b.el);
    const secs = +q.time || +S.timer || 0, parts = [];
    if (secs) {
      const fill = h("i"), bar = h("div", "qtimer", fill);
      requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.transition = "width " + secs + "s linear"; fill.style.width = "0%"; }));
      const t = setTimeout(() => { if (!finished) b.onTimeout(); }, secs * 1000);
      stopTimer = () => { clearTimeout(t); fill.style.width = getComputedStyle(fill).width; fill.style.transition = "none"; };
      parts.push(bar);
    }
    const prog = h("div", "qprog", h("i"));
    prog.firstChild.style.width = (i / qs.length) * 100 + "%";
    box.replaceChildren(h("div", "qhead", h("span", "", "Frage " + (i + 1) + " von " + qs.length), h("span", "", "✔ " + score), ...(q.points > 1 ? [h("span", "qpts", "×" + q.points + " Punkte")] : [])),
      prog, ...parts, h("h2", "qq", q.q), body, fb);
  };

  const end = () => {
    box.className = "quiz q-" + look() + " qend";
    const pct = qs.length ? Math.round((score / qs.length) * 100) : 0, ring = h("div", "qring", h("b", "", pct + "%"));
    ring.style.setProperty("--p", pct);
    box.replaceChildren(h("div", "qprog", Object.assign(h("i"), { style: "width:100%" })), h("h2", "qq", score + " von " + qs.length + " richtig"), ring,
      h("p", "muted", pct === 100 ? "Perfekt!" : pct >= 70 ? "Stark, fast alles gewusst." : "Schau noch einmal in die Skripte."),
      ...(S.outro ? [h("p", "", S.outro)] : []), btn("Nochmal üben", begin), link("#/quiz/" + slug + "/ergebnis", "Live-Ergebnisse", "btn ghost"));
  };

  const start = () => {
    const needName = !window.ME && !gName();
    if (!needName && !S.intro) return begin();
    const inp = h("input"); inp.value = "Gast " + (100 + Math.floor(Math.random() * 900)); inp.maxLength = 20;
    const go = () => { if (needName) setGName(inp.value.trim().slice(0, 20) || "Gast"); begin(); };
    inp.onkeydown = e => { if (e.key === "Enter") go(); };
    const reg = link("#/", "Konto erstellen", "inl"); reg.onclick = () => { authOpen = true; };
    box.className = "quiz q-" + look() + " qstart";
    box.replaceChildren(h("h2", "qq", data.title), ...(S.intro ? S.intro.split("\n").filter(Boolean).map(t => h("p", "", t)) : []),
      h("p", "muted", data.questions.length + " Fragen" + (S.timer ? " · " + S.timer + " Sekunden pro Frage" : "")),
      ...(needName ? [field("Gastname für diese Sitzung", inp)] : []), btn("Los geht's", go),
      ...(window.ME ? [] : [h("p", "muted", "Mit einem Konto sammelst du außerdem XP und Badges. ", reg)]));
  };

  db.rpc("get_quiz", { p_slug: slug }).then(({ data: d, error }) => {
    if (error || !d) return box.replaceChildren(h("p", "", "Quiz nicht gefunden."));
    data = d; S = d.settings || {};
    box.dataset.radar = radarLabel("Quiz", d.title);
    if (!d.questions.length) return box.replaceChildren(h("p", "muted", "Dieses Quiz hat noch keine Fragen."));
    start();
  });
  return box;
}

function quizResults(slug, opt = {}) {
  const look = opt.look || "standard", show = opt.show || "beides", box = h("div", "res res-" + look);
  box.dataset.radar = "Live-Auswertung";
  const avatarOf = r => { const av = h("div", "mini"); setAvatar(av, r.avatar, r.username, r.avatar_color, r.avatar_fx); return av; };
  const name = r => h("span", "", r.username, ...(r.guest ? [h("small", "muted", " Gast")] : []));
  const rankList = (list, n) => h("ol", "rank", ...list.slice(0, n).map(r => h("li", "", avatarOf(r), name(r), h("b", "", r.score + "/" + r.answered))));
  const podium = list => {
    const top = list.slice(0, 3), order = [1, 0, 2].filter(k => top[k]);
    return h("div", "podiumwrap", h("div", "podium", ...order.map(k => h("div", "pod p" + (k + 1), avatarOf(top[k]), h("b", "", top[k].username), h("small", "", top[k].score + "/" + top[k].answered), h("div", "pbase", String(k + 1))))),
      ...(list.length > 3 ? [rankList(list.slice(3), 7)] : []));
  };
  const ring = (p, label) => { const r = h("div", "rring", h("b", "", p + "%")); r.style.setProperty("--p", p); return h("div", "rring-wrap", r, h("small", "", label)); };
  const quoteOf = q => q.total ? Math.round((q.right / q.total) * 100) : 0;
  const nf = n => String(+Number(n).toFixed(2));
  const numberLine = q => {
    const val = +(q.key || {}).value, tol = +(q.key || {}).tol || 0, vs = q.values || [], u = q.unit ? " " + q.unit : "";
    const head = "Richtig: " + nf(val) + u + (tol ? " (Toleranzbereich " + nf(val - tol) + " bis " + nf(val + tol) + u + ")" : "");
    if (!vs.length) return h("div", "viz", h("p", "vlabel", head), h("p", "muted", "Noch keine Antworten."));
    let lo = Math.min(val - tol, ...vs.map(x => x.v)), hi = Math.max(val + tol, ...vs.map(x => x.v));
    if (hi === lo) { lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.12; lo -= pad; hi += pad;
    const pos = v => ((v - lo) / (hi - lo)) * 100 + "%", line = h("div", "nline", h("div", "axis"));
    if (tol) { const b = h("div", "band"); b.style.left = pos(val - tol); b.style.width = ((2 * tol) / (hi - lo)) * 100 + "%"; line.append(b); }
    const mark = h("div", "nmark"); mark.style.left = pos(val); line.append(mark);
    const lab = (t, v, cls) => { const e = h("div", "nlabel " + cls, t); e.style.left = pos(v); return e; };
    line.append(lab(nf(val) + u, val, "good"), ...(tol ? [lab(nf(val - tol), val - tol, "edge"), lab(nf(val + tol), val + tol, "edge")] : []));
    vs.forEach((x, k) => { const d = h("div", "nd " + (x.ok ? "ok" : "bad"), x.n > 1 ? String(x.n) : ""); d.title = nf(x.v) + u + " (" + x.n + "×)"; d.style.left = pos(x.v); d.style.setProperty("--s", 14 + Math.min(x.n, 8) * 3 + "px"); d.style.setProperty("--y", ((k % 3) - 1) * 18 + "px"); line.append(d); });
    return h("div", "viz", h("p", "vlabel", head), line, h("div", "vchips", ...vs.map(x => h("span", "vchip " + (x.ok ? "ok" : "bad"), nf(x.v) + u, h("small", "", "×" + x.n)))));
  };
  const viz = q => {
    const tot = q.total || 1;
    if (q.kind === "single" || q.kind === "tf" || q.kind === "multi") {
      const sum = Math.max(1, q.counts.reduce((a, b) => a + b, 0)), base = q.kind === "multi" ? tot : sum;
      return h("div", "viz", ...q.options.map((o, k) => { const good = q.kind === "multi" ? (q.key || []).includes(k) : k === q.correct;
        return h("div", "bar-row" + (good ? " right" : ""), h("span", "", (good ? "✔ " : "") + o), h("div", "bar", Object.assign(h("i"), { style: "width:" + Math.round((q.counts[k] / base) * 100) + "%" })), h("b", "", String(q.counts[k]))); }));
    }
    if (q.kind === "order") return h("div", "viz", h("p", "vlabel", "Richtige Reihenfolge"), h("ol", "vorder", ...q.options.map((o, k) => h("li", "", h("span", "", o), h("small", "", Math.round(((q.posRight || [])[k] || 0) / tot * 100) + "% richtig platziert")))));
    if (q.kind === "match") return h("div", "viz", h("p", "vlabel", "Richtige Zuordnung"), ...q.options.map((o, k) => { const p = Math.round(((q.pairs || [])[k] || 0) / tot * 100);
      return h("div", "vmatch", h("span", "", o), h("i", "vlink", "→"), h("b", "", (q.key || [])[k] || ""), h("div", "bar", Object.assign(h("i"), { style: "width:" + p + "%" })), h("small", "", p + "%")); }));
    if (q.kind === "free") return h("div", "viz", h("p", "vlabel", "Richtige Antworten"), h("div", "vchips", ...(q.key || []).map(a => h("span", "vchip ok", a))),
      h("p", "vlabel", "Gegebene Antworten"), h("div", "vchips", ...((q.answers || []).length ? q.answers.map(a => h("span", "vchip " + (a.ok ? "ok" : "bad"), a.text || "(leer)", h("small", "", "×" + a.n))) : [h("span", "muted", "Noch keine Antworten.")])));
    return numberLine(q);
  };
  const answers = qsn => h("div", "rqs", ...qsn.map(q => h("div", "rq", h("div", "rqhead", h("h4", "", q.q), ring(quoteOf(q), q.right + " von " + q.total + " richtig")), viz(q))));
  const paint = d => {
    const total = d.questions.reduce((a, q) => a + q.total, 0), right = d.questions.reduce((a, q) => a + q.right, 0), quote = total ? Math.round((right / total) * 100) : 0;
    const stat = (t, v) => h("div", "stat", h("b", "", String(v)), h("small", "", t));
    const rk = d.ranking.length ? (look === "podium" || look === "dashboard" ? podium(d.ranking) : rankList(d.ranking, look === "kompakt" ? 5 : 10)) : h("p", "muted", "Noch niemand dabei.");
    box.replaceChildren(h("h3", "", d.title), h("div", "rstats", stat("Teilnehmende", d.participants), stat("Antworten", total), stat("Trefferquote", quote + "%")),
      ...(show !== "antworten" ? [h("h3", "", "Ranking"), rk] : []), ...(show !== "ranking" && look !== "kompakt" ? [h("h3", "", "Antworten"), answers(d.questions)] : []));
  };
  const load = async () => {
    if (!box.isConnected && box.dataset.seen) return stopPoll();
    if (box.isConnected) box.dataset.seen = "1";
    const { data, error } = await db.rpc("quiz_results", { p_slug: slug });
    if (error || !data) return box.replaceChildren(h("p", "", "Keine Daten gefunden."));
    box.dataset.radar = radarLabel("Live-Auswertung", data.title);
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
