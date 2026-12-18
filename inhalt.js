// Seitenverzeichnis und Inhalte (hier pflegst du später Projekte, Skripte und Quizfragen)
const GROUPS = ["Aktuelles Projekt", "Ideenlabor", "Community"];
const PAGES = [
  { slug: "projekt", title: "4-Ohren-Modell", logo: "forum", desc: "Projektseite mit Inhalt", route: "#/p/vier-ohren", group: "Aktuelles Projekt" },
  { slug: "quiz", title: "Live-Quiz", logo: "quiz", desc: "Teste dein Wissen", route: "#/quiz/vier-ohren", group: "Aktuelles Projekt" },
  { slug: "skripte", title: "Skripte", logo: "skripte", desc: "Zusatzwissen", route: "#/p/vier-ohren/skript/sender", group: "Aktuelles Projekt" },
  { slug: "karten", title: "Karteikasten", logo: "karten", desc: "Prototyp", route: "#/lab/karteikasten", group: "Ideenlabor" },
  { slug: "monitor", title: "Retro-Monitor", logo: "puls", desc: "Prototyp", route: "#/lab/monitor", group: "Ideenlabor" },
  { slug: "fall", title: "Fallspiel", logo: "fall", desc: "Prototyp", route: "#/lab/fallspiel", group: "Ideenlabor" },
  { slug: "duell", title: "Fachbegriff-Duell", logo: "duell", desc: "Prototyp", route: "#/lab/duell", group: "Ideenlabor" },
  { slug: "archiv", title: "Archiv", logo: "archiv", desc: "Wissensdatenbank", route: "#/s/archiv", group: "Community", soon: true },
  { slug: "forum", title: "Forum", logo: "forum", desc: "Austausch", route: "#/s/forum", group: "Community", soon: true },
  { slug: "blog", title: "Blog", logo: "blog", desc: "Beiträge", route: "#/s/blog", group: "Community", soon: true },
  { slug: "trophaeen", title: "Trophäen", logo: "troph", desc: "Badges", route: "#/s/trophaeen", group: "Community", soon: true },
  { slug: "ideen", title: "Ideenlabor", logo: "ideen", desc: "Konzepte", route: "#/", group: "" }
];
const PROJEKT = {
  title: "Das 4-Ohren-Modell",
  intro: "Jede Nachricht hat vier Seiten. Wie sie ankommt, hängt davon ab, mit welchem Ohr wir hören. Hier findest du die Inhalte zum Vortrag, Skripte zum Nachlesen und das Quiz zum Testen. Die Texte sind ein Entwurf und sollten mit dem Unterrichtsmaterial abgeglichen werden.",
  scripts: [
    { id: "sender", title: "Das Nachrichtenquadrat", text: ["Friedemann Schulz von Thun beschreibt, dass jede Äußerung vier Botschaften gleichzeitig enthält: Sachinhalt, Selbstoffenbarung, Beziehung und Appell.", "Der Sender spricht mit vier Schnäbeln, der Empfänger hört mit vier Ohren. Missverständnisse entstehen, wenn beide unterschiedliche Seiten betonen."] },
    { id: "sach", title: "Sachinhalt", text: ["Worüber informiere ich? Es geht um Daten, Fakten und Sachverhalte.", "Beispiel: Ein Bewohner sagt: „Der Kaffee ist kalt.“ Sachlich heißt das: Die Temperatur des Kaffees ist niedrig."] },
    { id: "selbst", title: "Selbstoffenbarung", text: ["Was gebe ich von mir preis? Jede Nachricht verrät etwas über Gefühle, Bedürfnisse und Wertvorstellungen des Senders.", "Beispiel: „Der Kaffee ist kalt“ kann bedeuten: Ich bin heute schlecht gelaunt oder ich fühle mich nicht beachtet."] },
    { id: "beziehung", title: "Beziehung", text: ["Was halte ich von dir und wie stehen wir zueinander? Das zeigt sich in Wortwahl, Tonfall und Körpersprache.", "Wer überempfindlich auf dem Beziehungsohr hört, fühlt sich schnell angegriffen und bezieht vieles auf sich."] },
    { id: "appell", title: "Appell", text: ["Wozu möchte ich dich veranlassen? Fast jede Nachricht will etwas bewirken, offen oder versteckt.", "Beispiel: „Der Kaffee ist kalt“ meint vielleicht: Bring mir bitte einen neuen. Wer nur auf dem Appellohr hört, fühlt sich schnell zu allem verpflichtet."] },
    { id: "pflege", title: "Anwendung in der Pflege", text: ["Im Alltag hilft es, bewusst nachzufragen: Was könnte hinter der Aussage stecken? Das ist besonders wichtig bei Menschen, die ihre Bedürfnisse nicht direkt äußern.", "Tipp: Statt sofort auf den vermuteten Vorwurf zu reagieren, die Selbstoffenbarung ansprechen: „Sie wirken heute bedrückt. Möchten Sie darüber sprechen?“"] }
  ],
  extra: ["Buchtipp: Friedemann Schulz von Thun, Miteinander reden 1: Störungen und Klärungen.", "Verwandtes Thema: Die Axiome von Paul Watzlawick."]
};
const QUIZ = [
  { q: "Wer hat das Kommunikationsquadrat („4-Ohren-Modell“) entwickelt?", o: ["Paul Watzlawick", "Friedemann Schulz von Thun", "Paul Grice", "Carl Rogers"], a: 1, e: "Es stammt von Friedemann Schulz von Thun, dem Psychologen aus Hamburg." },
  { q: "Welche vier Seiten hat eine Nachricht?", o: ["Sache, Selbstoffenbarung, Beziehung, Appell", "Inhalt, Form, Ton, Ziel", "Sender, Empfänger, Kanal, Code", "Wahrheit, Qualität, Relevanz, Klarheit"], a: 0, e: "Sachinhalt, Selbstoffenbarung, Beziehung und Appell. Die letzte Antwort sind die Maximen von Grice." },
  { q: "Beifahrer sagt zum Fahrer: „Die Ampel ist grün.“ Welche Seite ist vermutlich gemeint?", o: ["Sachinhalt", "Selbstoffenbarung", "Beziehung", "Appell: „Fahr los!“"], a: 3, e: "Meist steckt dahinter der Appell, loszufahren. Der Sachinhalt (Ampel ist grün) ist nur die Verpackung." },
  { q: "Welche Frage gehört zur Beziehungsseite?", o: ["Worüber informiere ich?", "Was gebe ich von mir preis?", "Was halte ich von dir und wie stehen wir zueinander?", "Wozu möchte ich dich veranlassen?"], a: 2, e: "Die Beziehungsseite zeigt, wie Sender und Empfänger zueinander stehen." },
  { q: "Eine Bewohnerin sagt: „Hier zieht es.“ Was ist die Selbstoffenbarung?", o: ["Das Fenster ist offen.", "Mach bitte das Fenster zu.", "Mir ist kalt.", "Du lüftest zu viel."], a: 2, e: "„Mir ist kalt“ verrät etwas über die Sprecherin. Die zweite Antwort wäre der Appell, die letzte die Beziehung." },
  { q: "Wann entstehen laut Modell oft Missverständnisse?", o: ["Wenn niemand spricht", "Wenn Sender und Empfänger unterschiedliche Seiten betonen", "Wenn Fachwörter benutzt werden", "Wenn man zu leise spricht"], a: 1, e: "Wer mit dem Sachohr sendet und der andere mit dem Beziehungsohr hört, redet aneinander vorbei." }
];
const KARTEN = [
  ["Sachohr", "Worüber informiere ich? Daten, Fakten, Sachverhalte."],
  ["Selbstoffenbarungsohr", "Was gebe ich von mir preis? Gefühle, Bedürfnisse, Werte."],
  ["Beziehungsohr", "Was halte ich von dir? Wie stehen wir zueinander?"],
  ["Appellohr", "Wozu möchte ich dich veranlassen?"],
  ["Wer entwickelte das Modell?", "Friedemann Schulz von Thun."],
  ["„Hier zieht es.“ Appell?", "„Mach bitte das Fenster zu.“"],
  ["Was bedeutet „viersch­näbelig“?", "Der Sender sendet auf allen vier Seiten gleichzeitig."],
  ["Wie kann ich Missverständnisse verringern?", "Nachfragen und bewusst auf allen vier Ohren hören."]
];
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
  offen: { end: true, text: "Herr Weber seufzt: „Meine Tochter hat gestern nicht angerufen.“ Mit dem Selbstoffenbarungsohr hast du das eigentliche Anliegen erreicht. Der Kaffee war nur der Anlass." }
};
