// Symbole für Avatare und Hintergrund-Effekt (alle im 48x48-Raster)
const AV = {
  schlange: "M12 40h16a8 8 0 000-16H20a6 6 0 010-12h18M36 8l4 4-4 4",
  eule: "M10 12l7 5h14l7-5v22a14 14 0 01-28 0zM18 26m-3 0a3 3 0 106 0a3 3 0 10-6 0M30 26m-3 0a3 3 0 106 0a3 3 0 10-6 0M24 32l-2 4h4z",
  herz: "M24 42S6 31 6 19a9 9 0 0118-4 9 9 0 0118 4c0 12-18 23-18 23z",
  kapsel: "M10 28L28 10a8 8 0 0111 11L21 39a8 8 0 01-11-11zM19 19l11 11",
  molekuel: "M14 14m-6 0a6 6 0 1012 0a6 6 0 10-12 0M36 18m-4 0a4 4 0 108 0a4 4 0 10-8 0M24 36m-6 0a6 6 0 1012 0a6 6 0 10-12 0M19 18l3 12M33 21l-6 11",
  puls: "M4 26h10l5-14 8 26 5-12h12",
  kreuz: "M18 6h12v12h12v12H30v12H18V30H6V18h12z",
  stern: "M24 5l5.5 12 13 1.5-9.7 8.8 2.7 12.9L24 33l-11.5 7.2 2.7-12.9L5.5 18.5l13-1.5z",
  stethoskop: "M12 6v12a9 9 0 0018 0V6M9 6h6M27 6h6M21 27v6a8 8 0 0016 0v-1M37 28m-4 0a4 4 0 108 0a4 4 0 10-8 0",
  manschette: "M6 14h26v20H6zM12 14v20M26 14v20M32 24h6a4 4 0 014 4v4M42 36m-4 0a4 4 0 108 0a4 4 0 10-8 0",
  kanuele: "M5 43L22 26M22 26l5-5 5 5-5 5zM30 18l8-8M36 8l4 4",
  spritze: "M8 40l8-8M14 34l16-16 6 6-16 16zM30 18l8-8M34 8l6 6M18 26l4 4M22 22l4 4",
  thermometer: "M20 6a4 4 0 018 0v22a8 8 0 11-8 0zM24 14v18M24 36m-3 0a3 3 0 106 0a3 3 0 10-6 0",
  infusion: "M10 6h28M24 6v6M16 12h16v14a8 8 0 01-16 0zM24 34v10M24 44h-6M24 44h6M24 18v6",
  rollstuhl: "M18 6v18h14l6 14h6M16 34m-10 0a10 10 0 1020 0a10 10 0 10-20 0",
  lunge: "M24 6v16M24 22l-8 6M24 22l8 6M16 28c-6 2-8 10-6 14 2 3 8 2 10-2l4-12M32 28c6 2 8 10 6 14-2 3-8 2-10-2l-4-12",
  kruecke: "M16 6c6 0 10 2 12 8l-6 22M22 36l-2 8h8M26 20l-8 4",
  klingel: "M24 6v4M12 34c2-4 2-8 2-12a10 10 0 0120 0c0 4 0 8 2 12zM20 38a4 4 0 008 0",
  pillendose: "M10 14h28v6H10zM12 20h24v22H12zM18 28h12",
  haende: "M24 6c0 0-6 8-6 12a6 6 0 0012 0c0-4-6-12-6-12zM8 34h8l8 4h12a4 4 0 010 8H22l-6-3H8z"
};
// Farbschemata für Profilbilder (und optional die ganze Website): [dunkel, Hauptfarbe, hell]
const COLORS = {
  eis: ["#0ea5e9", "#38e1ff", "#a5b4fc"], glut: ["#ef4444", "#ff8a3d", "#ffd24a"], violett: ["#7c3aed", "#c07bff", "#ff7bd6"],
  gold: ["#d97706", "#ffd24a", "#fff08a"], rosa: ["#db2777", "#ff6fa8", "#ffb3d1"], mono: ["#6b7280", "#e6ece8", "#ffffff"]
};
// Badges und Trophäen (Regeln stehen in der Datenbankfunktion award_badges)
const BADGES = [
  { id: "visite", name: "Erste Visite", desc: "Eine Quizfrage beantworten", icon: "stethoskop" },
  { id: "treffer10", name: "Zehn Treffer", desc: "10 Quizfragen richtig beantworten", icon: "kapsel" },
  { id: "treffer50", name: "Fünfzig Treffer", desc: "50 Quizfragen richtig beantworten", icon: "pillendose" },
  { id: "makellos", name: "Makellos", desc: "Ein Quiz mit mindestens 3 Fragen komplett richtig lösen", icon: "stern" },
  { id: "autor", name: "Quizmeister", desc: "Ein eigenes Quiz erstellen", icon: "klingel" },
  { id: "monitor", name: "Monitor-Profi", desc: "15 Fälle im Vitalzeichen-Monitor richtig beurteilen", icon: "puls" },
  { id: "fallheld", name: "Fallheld", desc: "Das Fallspiel dreimal gut lösen", icon: "haende" },
  { id: "duellant", name: "Begriffs-Duellant", desc: "Das Fachbegriff-Duell dreimal spielen", icon: "molekuel" },
  { id: "level3", name: "Level 3", desc: "200 XP sammeln", icon: "lunge" },
  { id: "level5", name: "Level 5", desc: "400 XP sammeln", icon: "herz" }
];
