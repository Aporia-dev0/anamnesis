// Zweite Schicht: Symbole, die langsamer als die Seite mitscrollen und je eigene Wege gehen
const layer = document.getElementById("layer");
const NS = "http://www.w3.org/2000/svg";
const shapes = [
  { vb: "0 0 24 24", w: 22, d: "M12 2C12 2 4 12 4 17a8 8 0 0016 0C20 12 12 2 12 2z", n: 6 },
  { vb: "0 0 64 16", w: 70, d: "M2 8h10M12 3h24v10H12zM36 6h20M56 2v12M20 3v10M26 3v10M30 3v10", n: 5, edge: true },
  { vb: "0 0 40 16", w: 46, d: "M8 1h24a7 7 0 010 14H8A7 7 0 018 1zM20 1v14", n: 4 },
  { vb: "0 0 24 24", w: 20, d: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z", n: 4 },
  { vb: "0 0 64 20", w: 80, d: "M2 10h16l4-8 6 16 5-12 3 4h26", n: 4 },
  { vb: "0 0 24 24", w: 22, d: "M12 21s-8-5.5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.5-8 11-8 11z", n: 3 },
  { vb: "0 0 16 40", w: 16, d: "M6 4a2 2 0 014 0v20a5 5 0 11-4 0zM8 12v14", n: 3 },
  { vb: "0 0 40 16", w: 48, d: "M6 2h28a4 4 0 010 12H6A4 4 0 016 2zM15 2v12M25 2v12M18 6h.1M22 10h.1", n: 3 },
  { vb: "0 0 32 32", w: 30, d: "M4 8a4 4 0 108 0 4 4 0 10-8 0M21 10a3 3 0 106 0 3 3 0 10-6 0M12 25a4 4 0 108 0 4 4 0 10-8 0M11 11l3 10M21 12l-3 9", n: 3 }
];
["stethoskop","manschette","kanuele","spritze","thermometer","infusion","rollstuhl","lunge","kruecke","klingel","pillendose","haende"].forEach(k => shapes.push({ vb: "0 0 48 48", w: 38, d: AV[k], n: 2 }));
const rnd = (a, b) => a + Math.random() * (b - a);
const sign = () => Math.random() < 0.5 ? -1 : 1;
const items = shapes.flatMap(s => Array(s.n).fill(s));
items.sort(() => Math.random() - 0.5);
items.forEach((s, i) => {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", s.vb);
  svg.setAttribute("width", s.w * rnd(0.8, 1.5));
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", s.d);
  svg.append(p);
  const left = s.edge ? (Math.random() < 0.5 ? rnd(1, 7) : rnd(92, 98)) : rnd(1, 97);
  const r0 = rnd(-180, 180);
  const st = svg.style;
  st.left = left + "%";
  st.top = (i / items.length) * 100 + rnd(0, 2) + "%";
  st.opacity = rnd(0.09, 0.2);
  st.setProperty("--r0", r0 + "deg");
  st.setProperty("--r1", r0 + sign() * rnd(25, 140) + "deg");
  st.setProperty("--dx", sign() * rnd(30, 170) + "px");
  st.setProperty("--dy", sign() * rnd(70, 280) + "px");
  st.setProperty("--t", rnd(22, 55) + "s");
  st.animationDelay = -rnd(0, 55) + "s";
  layer.append(svg);
});
if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
  addEventListener("scroll", () => layer.style.transform = `translateY(${-scrollY * 0.3}px)`, { passive: true });
