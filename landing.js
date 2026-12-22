// Startseite für Gäste: Bauanleitung mit handgezeichneten Pfeilen und Kachel-Überblick
const handArrow = flip => {
  const s = sv("svg", { viewBox: "0 0 200 90", class: "harrow" + (flip ? " flip" : "") });
  s.append(sv("path", { d: "M14 10 C 44 4, 28 64, 102 50 S 172 34, 186 70", class: "hpath ghostline" }),
    sv("path", { d: "M12 14 C 40 8, 32 60, 100 54 S 170 38, 183 70", class: "hpath" }),
    sv("path", { d: "M168 60 L183 78 L198 61", class: "hpath hhead" }));
  return s;
};
const STEPS = [
  ["forum", "Projekt öffnen", "Scanne den QR-Code auf der Folie oder öffne unten das aktuelle Projekt. Dafür brauchst du kein Konto."],
  ["skripte", "Lesen und entdecken", "Auf der Projektseite findest du Inhaltsangabe, Skripte und Zusatzinfos zum Vortrag."],
  ["quiz", "Quiz starten", "Wähle einen Gastnamen und spiel mit. Deine Antworten zählen in der Live-Auswertung."],
  ["troph", "Ergebnis ansehen", "Auf der Auswertungsseite siehst du live, wie die Klasse antwortet, und das Ranking mit deinem Namen."],
  ["ideen", "Konto erstellen", "Mit einem Konto und Freischaltcode sammelst du XP und Badges, erstellst eigene Quizze und lernst mit Karteikarten."]
];
function buildLanding() {
  const root = document.getElementById("landing");
  if (root.dataset.built) return;
  root.dataset.built = "1";
  const steps = h("div", "bauplan");
  STEPS.forEach(([logo, title, text], i) => {
    steps.append(h("div", "bstep " + (i % 2 ? "r" : "l"), h("div", "bnum", String(i + 1)), h("div", "bpic", svgEl(logo, "blogo2")), h("div", "btext", h("b", "", title), h("p", "", text))));
    if (i < STEPS.length - 1) steps.append(h("div", "barrow " + (i % 2 ? "r" : "l"), handArrow(i % 2 === 0)));
  });
  const compare = h("div", "two", h("section", "panel", h("h3", "", "Als Gast"), h("ul", "ticks", ...["Projektseiten und Skripte lesen", "Quizze mit Gastnamen mitspielen", "Live-Auswertung ansehen", "Karteikarten durchblättern"].map(t => h("li", "", t)))),
    h("section", "panel", h("h3", "", "Mit Konto"), h("ul", "ticks plus", ...["XP, Level und Badges sammeln", "Eigene Quizze erstellen", "Karten sammeln und Fortschritt speichern", "Community, Profil und Ranking"].map(t => h("li", "", t)))));
  const reg = btn("Anmelden oder registrieren", () => { authOpen = true; render(); });
  root.append(h("section", "hero2", h("img", "emblem", ...[]), h("h1", "word big", "ANAMNESIS"), h("p", "motto", "Du weißt mehr, als du erinnerst."), reg),
    h("h3", "sec", "So funktioniert's"), steps, compare, h("h3", "sec", "Das findest du hier"), directory());
  root.querySelector("img.emblem").src = "emblem.svg";
}
