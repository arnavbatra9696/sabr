// Geometric SA/BR marks. Every letter sits in a 100-unit square, made only of straight lines and circle arcs.
const { trace, d } = require('../letters.js');
const G = 6; // gap between letters
// arc of a circle as one cubic, degrees clockwise on screen (0 = right, 90 = down)
function arc(cx, cy, r, a0, a1) {
  const q = Math.PI / 180, t0 = a0 * q, t1 = a1 * q, h = 4 / 3 * Math.tan((t1 - t0) / 4);
  const c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
  const p0 = [cx + r * c0, cy + r * s0], p1 = [cx + r * c1, cy + r * s1];
  return [p0, { curve: [p0[0] - h * r * s0, p0[1] + h * r * c0, p1[0] + h * r * s1, p1[1] - h * r * c1, ...p1] }];
}
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const dome = (x0, y0, x1, y1, r) => [[x0, y0, r, r], [x1, y0, r, r], [x1, y1], [x0, y1]];
const D = 180 / Math.PI;

// 1. Blocks: today's SABR letters, stacked, with slits wide enough for an icon
const a = 21, b = 29;
const blocks = {
  S: [[[100, 0], [100, a], [46, a], [46, b], [100, b], [100, 50], [75, 50], [100, 50, 25, 25], [100, 100, 25, 25], [0, 100], [0, 50 + b], [54, 50 + b], [54, 50 + a], [0, 50 + a], [0, 50], [25, 50], [0, 50, 25, 25], [0, 0, 25, 25]]],
  A: [[[50, 0], [100, 100], [54, 100], [54, 58], [46, 58], [46, 100], [0, 100]]],
  B: [[[0, 0], [100, 0, 25, 25], [100, 50, 25, 25], [75, 50], [100, 50, 25, 25], [100, 100, 25, 25], [0, 100]], box(28, a, 72, b), box(28, 50 + a, 72, 50 + b)],
  R: [[[0, 0], [100, 0, 25, 25], [100, 50, 25, 25], [50, 50], [100, 50, 50, 50], [100, 100], [54, 100], [54, 64], [46, 64], [46, 100], [0, 100]], box(28, a, 72, b)],
};
// 2. Half record: the wordmark's idea in squares. Domes and half discs only
const half = {
  S: [[[100, 0], [100, 20], [32, 20, 15, 15], [32, 35], [100, 35, 32.5, 32.5], [100, 100, 32.5, 32.5], [0, 100], [0, 80], [68, 80], [68, 65, 15, 15], [0, 65, 32.5, 32.5], [0, 0, 32.5, 32.5]]],
  A: [[[0, 100], [0, 0, 50, 50], [100, 0, 50, 50], [100, 100], [67, 100], [67, 68], [33, 68], [33, 100]], dome(33, 30, 67, 47, 17)],
  B: [[[0, 0], [100, 0, 25, 25], [100, 50, 25, 25], [75, 50], [100, 50, 25, 25], [100, 100, 25, 25], [0, 100]], dome(34, 17, 66, 33, 16), dome(34, 67, 66, 83, 16)],
  R: [[[0, 0], [100, 0, 25, 25], [100, 50, 25, 25], [50, 50], [100, 50, 50, 50], [100, 100], [67, 100], [67, 72, 17, 17], [33, 72, 17, 17], [33, 100], [0, 100]], dome(34, 17, 66, 33, 16)],
};
// 3. Whole record: four letters, each a quarter of one disc, round a spindle hole
const h = 15, on = (y) => Math.asin(y / 100) * D; // angle where the outer edge crosses a height
const record = {};
record.S = [[...arc(100, 100, 100, 180 + on(35), 270), [100, 31], [46, 31], [46, 40], [100, 40], ...arc(100, 100, h, 270, 180), [0, 100], ...arc(100, 100, 100, 180, 180 + on(26)), [66, 74], [66, 65]]];
record.A = [[[0, 0], ...arc(0, 100, 100, 270, 360), [68, 100], [68, 78], [34, 78], [34, 100], ...arc(0, 100, h, 360, 270)], [[34, 33], [68, 33, 27, 27], [68, 60], [34, 60]]];
record.B = [[...arc(100, 0, h, 180, 90), [100, 47, 20, 20], [80, 47], [100, 47, 20, 20], [100, 100], ...arc(100, 0, 100, 90, 180)], box(36, 24, 74, 33), box(46, 64, 78, 73)];
record.R = [[...arc(0, 0, h, 90, 0), ...arc(0, 0, 100, 0, on(46)), [62, 46], [62, 55], ...arc(0, 0, 100, on(55), Math.acos(.5) * D), [50, 62], [32, 62], ...arc(0, 0, 100, Math.acos(.32) * D, 90)], box(32, 21, 74, 30)];

// 4. S record: one disc, two cuts, a spindle hole. It reads as an S, and still does after half a turn
const P = 40, Q = 20, X = 42, rr = (P - Q) / 2, xe = 103; // cut from Q to P above and below the centre, X past it
const cut = [...arc(xe, xe, 100, 90, 180 - on(P)), [xe + X, xe + P, rr, rr], [xe + X, xe + Q, rr, rr], ...arc(xe, xe, 100, 180 - on(Q), 270),
  ...arc(xe, xe, 100, 270, 360 - on(P)), [xe - X, xe - P, rr, rr], [xe - X, xe - Q, rr, rr], ...arc(xe, xe, 100, 360 - on(Q), 450)];
const sdisc = { whole: [cut, [...arc(xe, xe, 10, 0, 90), ...arc(xe, xe, 10, 90, 180), ...arc(xe, xe, 10, 180, 270), ...arc(xe, xe, 10, 270, 360)]] };

const spot = { S: [0, 0], A: [100 + G, 0], B: [0, 100 + G], R: [100 + G, 100 + G] };
const segs = m => m.whole ? m.whole.map(trace) : 'SABR'.split('').flatMap(ch => m[ch].map(c => trace(c).map(s => s.map((v, i) => i ? v + spot[ch][(i + 1) % 2] : v))));
module.exports = { marks: { sdisc, record, half, blocks }, segs, path: m => segs(m).map(d).join(''), SIZE: 200 + G };
