// Zweite Schicht: Tropfen und Spritzen, die langsamer als die Seite mitscrollen
const layer = document.getElementById("layer");
const NS = "http://www.w3.org/2000/svg";
const shapes = [
  { vb: "0 0 24 24", w: 22, d: "M12 2C12 2 4 12 4 17a8 8 0 0016 0C20 12 12 2 12 2z" },
  { vb: "0 0 64 16", w: 70, d: "M2 8h10M12 3h24v10H12zM36 6h20M56 2v12M20 3v10M26 3v10M30 3v10", rot: 80 }
];
for (let i = 0; i < 26; i++) {
  const s = shapes[i % 3 === 0 ? 1 : 0];
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", s.vb);
  svg.setAttribute("width", s.w);
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", s.d);
  svg.append(p);
  const edge = s.rot ? (i % 2 ? 2 + Math.random() * 4 : 92 + Math.random() * 4) : Math.random() * 96;
  svg.style.left = edge + "%";
  svg.style.top = (i / 26) * 100 + Math.random() * 3 + "%";
  svg.style.animationDelay = -Math.random() * 14 + "s";
  if (s.rot) svg.style.rotate = s.rot + "deg";
  layer.append(svg);
}
if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
  addEventListener("scroll", () => layer.style.transform = `translateY(${-scrollY * 0.3}px)`, { passive: true });
