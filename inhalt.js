// Seitenverzeichnis und Inhalte (hier pflegst du später Projekte, Skripte und Quizfragen)
const GROUPS = ["Aktuelles Projekt", "Ideenlabor", "Community"];
const PAGES = [
  { slug: "projekt", title: "4-Ohren-Modell", logo: "forum", desc: "Projektseite mit Inhalt", route: "#/p/vier-ohren", group: "Aktuelles Projekt" },
  { slug: "quiz", title: "Live-Quiz", logo: "quiz", desc: "Teste dein Wissen", route: "#/quiz/vier-ohren", group: "Aktuelles Projekt", quiz: "vier-ohren" },
  { slug: "skripte", title: "Skripte", logo: "skripte", desc: "Zusatzwissen", route: "#/skripte", group: "Aktuelles Projekt" },
  { slug: "karten", title: "Karteikasten", logo: "karten", desc: "Decks sammeln", route: "#/lab/karteikasten", group: "Ideenlabor" },
  { slug: "monitor", title: "Vitalzeichen-Monitor", logo: "puls", desc: "Werte beurteilen", route: "#/lab/monitor", group: "Ideenlabor" },
  { slug: "fall", title: "Fallspiel", logo: "fall", desc: "Entscheidungen treffen", route: "#/lab/fallspiel", group: "Ideenlabor" },
  { slug: "duell", title: "Fachbegriff-Duell", logo: "duell", desc: "Begriffe zuordnen", route: "#/lab/duell", group: "Ideenlabor" },
  { slug: "archiv", title: "Archiv", logo: "archiv", desc: "Wissensdatenbank", route: "#/archiv", group: "Community" },
  { slug: "forum", title: "Forum", logo: "forum", desc: "Austausch", route: "#/s/forum", group: "Community", soon: true },
  { slug: "blog", title: "Blog", logo: "blog", desc: "Beiträge", route: "#/s/blog", group: "Community", soon: true },
  { slug: "trophaeen", title: "Trophäen", logo: "troph", desc: "Badges", route: "#/s/trophaeen", group: "Community", soon: true },
  { slug: "ideen", title: "Ideenlabor", logo: "ideen", desc: "Konzepte", route: "#/", group: "" }
];
const LOGOS = ["quiz", "skripte", "archiv", "forum", "blog", "troph", "admin", "ideen", "puls", "karten", "duell", "fall"];
const DUELL = [
  ["Dekubitus", "Druckgeschwür"], ["Tachykardie", "zu schneller Puls"], ["Hypotonie", "zu niedriger Blutdruck"],
  ["Dyspnoe", "Atemnot"], ["Obstipation", "Verstopfung"], ["Diarrhö", "Durchfall"],
  ["Kontraktur", "dauerhafte Gelenkversteifung"], ["Inkontinenz", "Unfähigkeit, Harn oder Stuhl zu halten"]
];
const FALL = {
  start: { text: "Herr Weber (eine erfundene Person) sitzt beim Mittagessen und sagt mürrisch: „Der Kaffee ist schon wieder kalt.“ Wie reagierst du?", ch: [
    ["„Dafür ist die Küche zuständig, nicht ich.“", "abwehr"], ["„Ich hole sofort einen frischen.“", "appell"], ["„Das klingt, als ärgert Sie heute etwas. Was beschäftigt Sie?“", "offen"]] },
  abwehr: { end: true, text: "Herr Weber schweigt und wendet sich ab. Du hast den Satz auf dem Beziehungsohr gehört (Vorwurf an dich) und dich verteidigt. Das Gespräch ist beendet, bevor es begann." },
  appell: { text: "Herr Weber nickt knapp. Du hast den Appell erkannt und erfüllt, das ist freundlich. Hinter der Äußerung könnte aber mehr stecken. Was tust du, wenn du zurückkommst?", ch: [["Kaffee abstellen und gehen.", "gut"], ["Kaffee abstellen und fragen, wie sein Tag war.", "offen"]] },
  gut: { end: true, text: "Herr Weber trinkt schweigend. Du hast sachlich und appellbezogen geholfen, die Selbstoffenbarung (Wie geht es ihm?) blieb unbeachtet." },
  offen: { end: true, good: true, text: "Herr Weber seufzt: „Meine Tochter hat gestern nicht angerufen.“ Mit dem Selbstoffenbarungsohr hast du das eigentliche Anliegen erreicht. Der Kaffee war nur der Anlass." }
};
