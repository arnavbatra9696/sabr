// SABR custom wordmark: the letters, drawn from geometry. Units: cap height 700, y runs down.
// A contour is a list of corners [x, y, rIn, rOut, k]. rIn/rOut are how far the curve reaches back
// along the edge coming in and forward along the edge going out; k is the curve's tension (.5523 = circle).
const K = .6, C = .5523;
const box = (x0, y0, x1, y1, r = 0, k = C) => [[x0, y0, r, r, k], [x1, y0, r, r, k], [x1, y1, r, r, k], [x0, y1, r, r, k]];

function groove() { // one 48-unit line cut through every letter
  const W = 1000, a = 201, b = 249, c = 451, d = 499, r = 24, L = 300, R = 700, m0 = 476, m1 = 524;
  return { gap: 48, S: { w: W, c: [[[W, 0], [W, a], [L, a, r, r, C], [L, b, r, r, C], [W, b, 330, 225, K], [W, 700, 225, 330, K], [0, 700], [0, d], [R, d, r, r, C], [R, c, r, r, C], [0, c, 330, 225, K], [0, 0, 225, 330, K]]] },
    A: { w: W, c: [[[0, 700], [0, 0, 400, 420, K], [W, 0, 420, 400, K], [W, 700], [m1, 700], [m1, 430, r, r, C], [m0, 430, r, r, C], [m0, 700]], box(L, a, R, b, r)] },
    B: { w: W, c: [[[0, 0], [W - 24, 0, 250, 175, K], [W - 24, 344, 172, 130, K], [W - 178, 350], [W, 356, 154, 172, K], [W, 700, 175, 250, K], [0, 700]], box(L, a, R, b, r), box(L, c, R, d, r)] },
    R: { w: W, c: [[[0, 0], [W - 24, 0, 330, 225, K], [W - 24, c, 225, 260, K], [W - 330, c + 3], [W, c + 6, 300, 243, C], [W, 700], [m1, 700], [m1, 560, r, r, C], [m0, 560, r, r, C], [m0, 700], [0, 700]], box(L, a, R, b, r)] } };
}
// the inside edge of the sweeping A: part of a quarter ellipse, foot (300,700) to top (760,180), as one cubic
function arc(y0, y1) {
  const cx = 760, cy = 700, rx = 460, ry = 520, th = y => Math.asin(Math.min(1, (cy - y) / ry));
  const t0 = th(y0), t1 = th(y1), h = 4 / 3 * Math.tan((t1 - t0) / 4);
  const P = t => [cx - rx * Math.cos(t), cy - ry * Math.sin(t)], T = t => [rx * Math.sin(t), -ry * Math.cos(t)];
  const p0 = P(t0), p1 = P(t1), a = T(t0), b = T(t1);
  return [p0, { curve: [p0[0] + h * a[0], p0[1] + h * a[1], p1[0] - h * b[0], p1[1] - h * b[1], ...p1] }];
}
function sweep() { // A rises in a quarter turn, R's leg falls in the same quarter turn
  const W = 1000, a = 180, b = 260, c = 440, d = 520, r = 40, L = 300;
  return { gap: 44, S: { w: W, c: [[[W, 0], [W, a], [L + 20, a, r, r, C], [L + 20, b, r, r, C], [W, b, 400, 240, K], [W, 700, 200, 330, K], [0, 700], [0, d], [680, d, r, r, C], [680, c, r, r, C], [0, c, 330, 200, K], [0, 0, 240, 400, K]]] },
    A: { w: W, c: [[[0, 700], [0, 0, 640, 760, C], [W, 0], [W, 700], [700, 700], [700, 530], ...arc(530, 700)], [...arc(184.45, 365), [700, 365]]] },
    B: { w: W, c: [[[0, 0], [W - 40, 0, 250, 170, C], [W - 40, 334, 167, 130, K], [W - 194, 340], [W, 346, 170, 177, K], [W, 700, 180, 330, C], [0, 700]], [[L, a], [690, a, r, r, C], [690, b, r, r, C], [L, b]], [[L, c], [690, c, r, r, C], [690, d, r, r, C], [L, d]]] },
    R: { w: W, c: [[[0, 0], [W - 24, 0, 330, 220, C], [W - 24, c, 220, 260, K], [W - 330, c + 3], [W, c + 6, 300, 254, C], [W, 700], [690, 700], [690, d, 180, 250, C], [L, d], [L, 700], [0, 700]], [[L, a], [690, a, r, r, C], [690, b, r, r, C], [L, b]]] } };
}
function half() { // every opening is a half record, flat side down
  const W = 1000, a = 155, b = 275, c = 425, d = 545, L = 300, R = 700, h = 120;
  const dome = (x0, y0, x1, y1) => [[x0, y0, y1 - y0, (x1 - x0) / 2, C], [x1, y0, (x1 - x0) / 2, y1 - y0, C], [x1, y1], [x0, y1]];
  return { gap: 44, S: { w: W, c: [[[W, 0], [W, a], [L, a, 200, h, C], [L, b], [W, b, 330, 212, K], [W, 700, 212, 330, K], [0, 700], [0, d], [R, d], [R, c, h, 200, C], [0, c, 330, 212, K], [0, 0, 212, 330, K]]] },
    A: { w: W, c: [[[0, 700], [0, -8, 508, 500, C], [W, -8, 500, 508, C], [W, 700], [R, 700], [R, 545], [L, 545], [L, 700]], dome(L, 205, R, 405)] },
    B: { w: W, c: [[[0, 0], [W - 24, 0, 250, 175, K], [W - 24, 344, 172, 130, K], [W - 178, 350], [W, 356, 154, 172, K], [W, 700, 175, 250, K], [0, 700]], dome(L, a, R, b), dome(L, c, R, d)] },
    R: { w: W, c: [[[0, 0], [W - 24, 0, 330, 212, K], [W - 24, c, 212, 260, K], [W - 330, c + 3], [W, c + 6, 300, 269, C], [W, 700], [R, 700], [R, 545, 155, 200, C], [L, 545, 200, 155, C], [L, 700], [0, 700]], dome(L, a, R, b)] } };
}
// corners -> segments: ['M',x,y] ['L',x,y] ['C',x1,y1,x2,y2,x,y]
function trace(pts) {
  const out = [], n = pts.length, to = (p, q, t) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) * t / l, p[1] + (q[1] - p[1]) * t / l]; };
  let last;
  const line = p => { if (!last) out.push(['M', ...p]); else if (Math.hypot(p[0] - last[0], p[1] - last[1]) > .01) out.push(['L', ...p]); last = p; };
  pts.forEach((p, i) => {
    if (p.curve) { out.push(['C', ...p.curve]); last = p.curve.slice(-2); return; }
    const [x, y, ri = 0, ro = 0, k = C] = p, q = pts[(i + n - 1) % n], a = q.curve ? q.curve.slice(-2) : q, b = pts[(i + 1) % n];
    if (!ri) return line([x, y]);
    const s = to(p, a, ri), e = to(p, b, ro); line(s);
    out.push(['C', ...to(p, a, ri * (1 - k)), ...to(p, b, ro * (1 - k)), ...e]); last = e;
  });
  return out;
}
const num = v => +v.toFixed(2);
const d = segs => segs.map(s => s[0] + s.slice(1).map(num).join(' ')).join('') + 'Z';
module.exports = { groove, sweep, half, trace, d };
