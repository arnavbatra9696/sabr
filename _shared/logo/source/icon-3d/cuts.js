// Machined-disc ideas: solid parts minus cuts. Centre is 0,0 and the disc radius is 100.
// A cut is a centreline (list of points) and a width; its ends are round.
const Q = Math.PI / 180, at = (r, a) => [r * Math.cos(a * Q), r * Math.sin(a * Q)];
const arc = (r, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) / 3); return Array.from({ length: n + 1 }, (_, i) => at(r, a0 + (a1 - a0) * i / n)); };
const disc = [arc(100, 0, 357)];
const half = (a, dx, dy) => arc(100, a, a + 180).map(([x, y]) => [x + dx, y + dy]);
const G = 4, V = 30; // half the gap between the two sides, and how far each one slips
// the full steel tile: a slab with two cuts that make an S
const slab = { round: 44, solid: [[[-122, -122], [122, -122], [122, 122], [-122, 122]]], holes: [[0, 0]] };
const both = c => [c, c.map(([x, y]) => [-x, -y])];
const straight = both([[170, -54], [-46, -54]]), wrap = both([[170, -52], ...arc(52, -90, -192)]);
module.exports = {
  wrap: { ...slab, w: 25, hole: 14, cuts: wrap },
  bleed: { solid: [[[-200, -200], [200, -200], [200, 200], [-200, 200]]], holes: [[0, 0]], w: 25, hole: 14, cuts: wrap }, // icon steel to every edge; the phone rounds it
  wrap2: { ...slab, w: 25, hole: 12.5, cuts: both([[170, -61], ...arc(61, -90, -150)]) }, // the wordmark's S cut
  label: { ...slab, w: 24, hole: 11, cuts: straight },
  grooves: { ...slab, w: 24, hole: 13, cuts: both([[170, -42], [-50, -42]]) },
  inlay: { ...slab, w: 24, hole: 13, cuts: [...both([[170, -40], [-46, -40]]), Object.assign(arc(104, 0, 360), { w: 7 })] },
  wraplabel: { ...slab, w: 22, hole: 10, cuts: both([[170, -58], ...arc(58, -90, -192)]) },
  sides: { solid: [half(90, -G, -V), half(270, G, V)], hole: 13, holes: [[-G, -V], [G, V]], cuts: [] },
  slide: { solid: [half(180, V, -G), half(0, -V, G)], hole: 13, holes: [[V, -G], [-V, G]], cuts: [] },
  drop: { solid: [half(180, 0, 36)], hole: 16, holes: [[0, 36]], cuts: [], slot: [-122, 122, 47, 22] },
  path: { solid: disc, w: 17, hole: 15, holes: [[0, 0]], cuts: [[at(125, -90), ...arc(56, -90, 215), [0, 0]]] },
  halves: { solid: [half(180, 0, -G), half(0, 0, G)], hole: 13, holes: [[0, -G], [0, G]], cuts: [] },
  tile: { round: 44, solid: [[[-122, -122], [122, -122], [122, 122], [-122, 122]]], w: 26, hole: 14, holes: [[0, 0]], cuts: [[[170, -38], [-50, -38]], [[-170, 38], [50, 38]]] },
};
