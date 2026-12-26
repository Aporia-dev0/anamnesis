// Weitere Bausteine: Video, Countdown, Fachbegriff-Karten, Checkliste, Download
Object.assign(MIME, { docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", doc: "application/msword",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xls: "application/vnd.ms-excel" });

const ytId = u => { const m = String(u || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/); return m ? m[1] : null; };
function ytFrame(b) {
  const id = ytId(b.url), f = h("iframe");
  f.src = "https://www.youtube-nocookie.com/embed/" + id + (+b.start ? "?start=" + (+b.start | 0) : "");
  f.title = b.title || "Video"; f.allowFullscreen = true; f.loading = "lazy"; f.referrerPolicy = "strict-origin-when-cross-origin";
  f.setAttribute("allow", "encrypted-media; picture-in-picture; fullscreen");
  f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation allow-popups");
  return f;
}
function sideBox(tile, textEls, pos) {
  if (pos === "links" || pos === "rechts") return [h("div", "side side-" + (pos === "rechts" ? "r" : "l"), tile, h("div", "stxt", ...textEls))];
  if (pos === "mitte") return [h("div", "centerbox", tile), ...textEls];
  return [...textEls, tile];
}

// ---- Countdown ----
const CDS = new Set(), p2 = n => String(n).padStart(2, "0");
const parts = ms => { const s = Math.floor(ms / 1000); return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 }; };
setInterval(() => CDS.forEach(c => c.el.isConnected || c.el.dataset.fresh ? c.tick() : CDS.delete(c)), 1000);
function regCd(c) { c.el.dataset.fresh = "1"; setTimeout(() => delete c.el.dataset.fresh, 2000); CDS.add(c); c.tick(); return c.el; }
function cdChip(iso) {
  const t = new Date(iso).getTime(), el = h("span", "cdchip");
  if (isNaN(t)) { el.textContent = "(Datum fehlt)"; return el; }
  return regCd({ el, tick() { const r = t - Date.now(); if (r <= 0) return el.textContent = "jetzt"; const v = parts(r); el.textContent = "noch " + v.d + " T " + p2(v.h) + ":" + p2(v.m) + ":" + p2(v.s); } });
}
function richNodes(str) {
  const out = [], re = /\{countdown:([0-9T:+\-. Z]+)\}/g; let last = 0, m;
  while ((m = re.exec(str))) { if (m.index > last) out.push(str.slice(last, m.index)); out.push(cdChip(m[1])); last = re.lastIndex; }
  if (last < str.length) out.push(str.slice(last));
  return out.length ? out : [""];
}
function makeCountdown(b) {
  const t = new Date(b.at).getTime(), from = new Date(b.from || Date.now()).getTime(), design = b.design || "digital";
  const wrap = h("div", "cd cd-" + design, ...(b.title ? [h("b", "cdtitle", b.title)] : [])), body = h("div", "cdbody");
  wrap.append(body);
  if (isNaN(t)) { body.append(h("span", "muted", "Datum fehlt")); return wrap; }
  let update;
  const labels = ["Tage", "Std", "Min", "Sek"];
  if (design === "digital") {
    const refs = labels.map(l => { const n = h("b", "", "00"); body.append(h("div", "u", n, h("small", "", l))); return n; });
    update = r => { const v = parts(r); [v.d, v.h, v.m, v.s].forEach((x, i) => refs[i].textContent = p2(x)); };
  } else if (design === "ringe") {
    const rings = labels.map((l, i) => {
      const C = 163.36, svg = sv("svg", { viewBox: "0 0 64 64", class: "ringu" }), bar = sv("circle", { cx: 32, cy: 32, r: 26, class: "rbar2", transform: "rotate(-90 32 32)", "stroke-dasharray": "0 " + C });
      const tx = sv("text", { x: 32, y: 37, "text-anchor": "middle", class: "rtext2" });
      svg.append(sv("circle", { cx: 32, cy: 32, r: 26, class: "rtrack2" }), bar, tx); body.append(h("div", "u", svg, h("small", "", l)));
      return { bar, tx, C, max: [30, 24, 60, 60][i] };
    });
    update = r => { const v = parts(r), a = [v.d, v.h, v.m, v.s]; rings.forEach((g, i) => { g.tx.textContent = p2(a[i]); g.bar.setAttribute("stroke-dasharray", (Math.min(a[i], g.max) / g.max) * g.C + " " + g.C); }); };
  } else if (design === "kompakt") {
    const s = h("span", "cdline"); body.append(s);
    update = r => { const v = parts(r); s.textContent = "Noch " + v.d + " T " + p2(v.h) + ":" + p2(v.m) + ":" + p2(v.s); };
  } else {
    const fill = h("i"), s = h("small", "muted"); body.append(h("div", "bar", fill), s);
    update = r => { const v = parts(r); fill.style.width = Math.min(100, Math.max(0, (1 - r / Math.max(1, t - from)) * 100)) + "%"; s.textContent = "Noch " + v.d + " Tage, " + v.h + " Std, " + v.m + " Min"; };
  }
  return regCd({ el: wrap, tick() { const r = t - Date.now(); if (r <= 0) { body.replaceChildren(h("div", "cddone", b.done || "Es ist soweit!")); CDS.delete(this); } else update(r); } });
}

// ---- Anzeige ----
const mbText = n => n > 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
const hashStr = s => { let x = 0; for (const c of s) x = (x * 31 + c.charCodeAt(0)) | 0; return x; };
function renderExtra2(b) {
  switch (b.type) {
    case "video": {
      if (!ytId(b.url)) return [h("p", "muted", "Kein gültiger YouTube-Link.")];
      return [...(b.title ? [h("h3", "", b.title)] : []), radarMark(h("div", "vbox", ytFrame(b)), radarLabel("Video", b.title))];
    }
    case "videoside": {
      if (!ytId(b.url)) return [h("p", "muted", "Kein gültiger YouTube-Link.")];
      return sideBox(radarMark(h("div", "vbox small", ytFrame(b)), radarLabel("Video", b.title)), [...(b.title ? [h("h3", "", b.title)] : []), ...paras(b.text)], b.side === "rechts" ? "rechts" : "links");
    }
    case "countdown": return sideBox(makeCountdown(b), paras(b.text), b.pos || "voll");
    case "flip": return [h("div", "flips", ...(b.items || []).map(x => { const f = h("div", "flip", h("div", "fin", h("div", "ff", h("b", "", x.term || ""), h("small", "", "Fachbegriff")), h("div", "flipback", x.def || ""))); f.tabIndex = 0; f.onclick = () => f.classList.toggle("on"); return f; }))];
    case "checklist": {
      const items = b.items || [], key = "anamnesis_chk_" + hashStr((b.title || "") + items.map(x => x.text).join("|"));
      let st = []; try { st = JSON.parse(localStorage.getItem(key) || "[]"); } catch {}
      const bar = h("div", "bar", h("i")), cnt = h("small", "muted"), upd = () => { const n = st.filter(Boolean).length; bar.firstChild.style.width = items.length ? n / items.length * 100 + "%" : "0"; cnt.textContent = n + " / " + items.length; };
      const rows = items.map((x, i) => { const c = h("input"); c.type = "checkbox"; c.checked = !!st[i]; c.onchange = () => { st[i] = c.checked; try { localStorage.setItem(key, JSON.stringify(st)); } catch {} upd(); }; return h("label", "chk2", c, x.text || ""); });
      upd();
      return [radarMark(h("div", "checklist", ...(b.title ? [h("h3", "", b.title)] : []), bar, cnt, ...rows), radarLabel("Checkliste", b.title))];
    }
    case "download": {
      if (!httpsOnly(b.url)) return [];
      const a = link(b.url, "", "dl"); a.target = "_blank"; a.rel = "noopener";
      a.append(svgEl("skripte", "dlicon"), h("div", "dltxt", h("b", "", b.title || "Datei"), h("small", "", [b.desc, b.ext ? b.ext.toUpperCase() : "", b.size ? mbText(b.size) : ""].filter(Boolean).join(" · "))), h("span", "dlbtn", "Herunterladen"));
      return [a];
    }
    default: return typeof renderExtra3 === "function" ? renderExtra3(b) : [];
  }
}

// ---- Editor ----
Object.assign(BLOCK_DEF, {
  video: { name: "Video (groß, YouTube)", f: [], init: () => ({ url: "", title: "", start: 0 }), ui: b => h("div", "", field("YouTube-Link", input(b.url, v => b.url = v)), field("Titel (optional)", input(b.title, v => b.title = v)), field("Start bei Sekunde (optional)", input(b.start, v => b.start = v, "number"))) },
  videoside: { name: "Video (klein, mit Text daneben)", f: [], init: () => ({ url: "", title: "", text: "", side: "links", start: 0 }), ui: b => h("div", "",
    field("YouTube-Link", input(b.url, v => b.url = v)), field("Titel (optional)", input(b.title, v => b.title = v)), field("Video steht", select([["links", "Links vom Text"], ["rechts", "Rechts vom Text"]], b.side, v => b.side = v)),
    field("Text daneben", area(b.text, v => b.text = v)), field("Start bei Sekunde (optional)", input(b.start, v => b.start = v, "number"))) },
  countdown: { name: "Countdown-Kachel", f: [], init: () => ({ title: "", at: "", from: new Date().toISOString(), design: "digital", pos: "voll", text: "", done: "Es ist soweit!" }), ui: b => {
    const code = h("code", "tok"), upd = () => code.textContent = "{countdown:" + (b.at || "2027-01-15T08:00") + "}";
    upd();
    return h("div", "", field("Titel", input(b.title, v => b.title = v)), field("Zeitpunkt", input(b.at, v => { b.at = v; upd(); }, "datetime-local")),
      field("Design", select([["digital", "Digital (leuchtende Ziffern)"], ["ringe", "Ringe"], ["kompakt", "Kompakt (eine Zeile)"], ["balken", "Fortschrittsbalken"]], b.design, v => b.design = v)),
      field("Position", select([["voll", "Volle Breite"], ["mitte", "Zentriert"], ["links", "Links, Text daneben"], ["rechts", "Rechts, Text daneben"]], b.pos, v => b.pos = v)),
      field("Begleittext (optional)", area(b.text, v => b.text = v)), field("Text nach Ablauf", input(b.done, v => b.done = v)),
      field("Platzhalter zum Einfügen in Text oder Tabellenzellen", code));
  } },
  flip: { name: "Fachbegriff-Karten (drehbar)", f: [], init: () => ({ items: [{ term: "", def: "" }] }), ui: b => listUI(b.items, [["term", "Fachbegriff"], ["def", "Bedeutung", "area"]], { term: "", def: "" }, "+ Karte") },
  checklist: { name: "Checkliste (speichert im Browser)", f: [], init: () => ({ title: "", items: [{ text: "" }] }), ui: b => h("div", "", field("Titel (optional)", input(b.title, v => b.title = v)), listUI(b.items, [["text", "Punkt"]], { text: "" }, "+ Punkt")) },
  download: { name: "Download-Kachel", f: [], init: () => ({ title: "", desc: "", url: "", ext: "", size: 0 }), ui: b => {
    const status = h("small", "muted", b.url ? "Datei hinterlegt." : ""), urlIn = input(b.url, v => b.url = v), file = fileInput(".pdf,.pptx,.ppt,.docx,.doc,.xlsx,.xls");
    file.onchange = async () => {
      const f = file.files[0]; if (!f) return;
      const ext = f.name.split(".").pop().toLowerCase();
      if (!["pdf", "pptx", "ppt", "docx", "doc", "xlsx", "xls"].includes(ext)) return status.textContent = "Erlaubt sind PDF, PPT(X), DOC(X) und XLS(X).";
      if (f.size > 10 * 1024 * 1024) return status.textContent = "Die Datei ist größer als 10 MB.";
      status.textContent = "Lade hoch …";
      try { b.url = await uploadMedia(f, "dateien"); b.ext = ext; b.size = f.size; urlIn.value = b.url; if (!b.title) b.title = f.name.replace(/\.[^.]+$/, ""); status.textContent = "Hochgeladen."; } catch (e) { status.textContent = e.message || String(e); }
    };
    return h("div", "", field("Titel", input(b.title, v => b.title = v)), field("Beschreibung (optional)", input(b.desc, v => b.desc = v)), field("Datei hochladen (bis 10 MB)", file), status, field("oder Adresse (https://…)", urlIn));
  } }
});
