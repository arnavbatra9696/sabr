// The final SABR wordmark and flat icon. Run: node word.js  (writes the SVGs into _shared/logo)
// Always flat, never brushed steel (owner, 2026-12-28); only the icon is steel. The letters are solid blocks, one cut width, round ends, quarter-turn bends.
// Letters are centred on 0,0 and 244 high. X = half a letter's width, w = cut width, R = the bend's radius.
const { trace, d } = require('../letters.js'), Q = Math.PI / 180, C = .5523;
function arc(cx, cy, r, a0, a1) { // a quarter turn or less, as one cubic
  const t0 = a0 * Q, t1 = a1 * Q, h = 4 / 3 * Math.tan((t1 - t0) / 4), c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
  const p = [cx + r * c0, cy + r * s0], q = [cx + r * c1, cy + r * s1];
  return [p, { curve: [p[0] - h * r * s0, p[1] + h * r * c0, q[0] + h * r * s1, q[1] - h * r * c1, ...q] }];
}
const slot = (x0, x1, y, w) => [[x0, y - w / 2, w / 2, w / 2, C], [x1, y - w / 2, w / 2, w / 2, C], [x1, y + w / 2, w / 2, w / 2, C], [x0, y + w / 2, w / 2, w / 2, C]];
// a closed slot whose ends can turn down with the letter: radius rb, bl / br degrees at the left / right end
const bent = (x0, x1, y, w, rb, bl, br) => { const c = w / 2, a = 270 - bl, b = 270 + br, P = (x, t) => [x + rb * Math.cos(t * Q), y + rb + rb * Math.sin(t * Q)], l = P(x0, a), r = P(x1, b);
  return [...(bl ? arc(x0, y + rb, rb - c, 270, a) : []), ...arc(...l, c, a - 180, a - 90), ...arc(...l, c, a - 90, a), ...(bl ? arc(x0, y + rb, rb + c, a, 270) : []),
    ...(br ? arc(x1, y + rb, rb + c, 270, b) : []), ...arc(...r, c, b, b + 90), ...arc(...r, c, b + 90, b + 180), ...(br ? arc(x1, y + rb, rb - c, b, 270) : [])]; };
const hole = r => [0, 90, 180, 270].flatMap(a => arc(0, 0, r, a, a + 90));
const turn = c => c.map(p => p.curve ? { curve: p.curve.map(v => -v) } : [-p[0], -p[1], ...p.slice(2)]);
// The S cut: in from the edge, then `sweep` degrees round the spindle. Used by the wordmark and by the icon.
function sCut(X, w, R, sweep) {
  const c = w / 2, a = 270 - sweep, cx = R * Math.cos(a * Q), cy = R * Math.sin(a * Q);
  return [[X, -R - c], ...arc(0, 0, R + c, 270, a), ...arc(cx, cy, c, a, a - 90), ...arc(cx, cy, c, a - 90, a - 180), ...arc(0, 0, R - c, a, 270), [X, -R + c]];
}
// Silhouettes for the A, from the shoulders up (left to right). The feet are always square
const A = {
  dome: X => [[-X, -122, 122, 122, C], [X, -122, 122, 122, C]],
  shoulder: X => [[-X, -122, 61, 61, C], [X, -122, 61, 61, C]], // the same corner as B and R
  soft: X => [[-X, -122, 30, 30, C], [X, -122, 30, 30, C]],
  chamfer: X => [[-X, -52], [-X + 70, -122], [X - 70, -122], [X, -52]],
  taper: X => [[-X + 62, -122], [X - 62, -122]], // straight sloping sides, flat top
  taperSoft: X => [[-X + 58, -122, 34, 34, C], [X - 58, -122, 34, 34, C]],
  blend: X => [[-X + 32, -122, 30, 30, C], [X - 32, -122, 30, 30, C]], // half the slope of taper, the corner of soft
  blendSharp: X => [[-X + 32, -122], [X - 32, -122]],
  lean: X => [[-X, -122, 80, 80, C], [X, -122]], // the S's round corner on one side, square on the other
  slope: X => [[-X + 120, -122], [X, -122]], // one straight slope, one upright
  peak: X => [[-34, -122], [34, -122]], // nearly the triangle of today's logo
};
function word({ a = 'dome', AX, aShift = 0, X, SX = X, w, R, sweep = 90, spindle, inset, aIn = 14, aY = -34, aDoor = 58, rDoor = 66, rb = 0, bend = 60, aX = X - inset - aIn }) {
  const c = w / 2, H = 122, L = 61, l = -X + inset, r = X - inset, door = y => [[c, H], [c, y, c, c, C], [-c, y, c, c, C], [-c, H]];
  const side = [[-SX, -H, 80, 80, C], [SX, -H], ...sCut(SX, w, R, sweep)];
  return { X, SX, AX: AX || X, gap: 20, letters: [
    [[...side, ...turn(side)], ...(spindle ? [hole(spindle)] : [])],
    [[[-(AX || X), H], ...A[a](AX || X), [AX || X, H], ...door(aDoor)], rb ? bent(-aX, aX, aY, w, rb * 1.2, bend, bend) : slot(-aX + aShift, aX + aShift, aY, w)],
    [[[-X, -H], [X, -H, L, L, C], [X, 0, L, L, C], [X - L - 10, 0], [X, 0, L, L, C], [X, H, L, L, C], [-X, H]], rb ? bent(l, r - 20, -68, w, rb, 0, 52) : slot(l, r, -61, w), rb ? bent(l, r - 20, 54, w, rb, 0, 52) : slot(l, r, 61, w)],
    [[[-X, -H], [X, -H, L, L, C], [X, 0, L, L, C], [X - H, 0], [X, 0, H, H, C], [X, H], ...door(rDoor), [-X, H]], rb ? bent(l, r - 20, -68, w, rb, 0, 52) : slot(l, r, -61, w)]] };
}
const shape = { X: 165, SX: 150, w: 25, R: 61, sweep: 60, inset: 64, aY: -38, aDoor: 44, rDoor: 50, spindle: 0 };
const cuts = {
  final: word({ ...shape, a: 'blendSharp', aX: 80, aY: -50, aDoor: 36 }),
};
for (const k in cuts) { const o = cuts[k]; const half = [o.SX, o.AX, o.X, o.X]; let x = 0; o.at = half.map(h => { x += 2 * h + o.gap; return x - o.gap - h; }); o.size = [x - o.gap, 244];
  o.segs = o.letters.flatMap((cs, n) => cs.map(p => trace(p).map(s => s.map((v, i) => i ? v + (i % 2 ? o.at[n] : 122) : v))));
  o.path = o.segs.map(d).join(''); }
module.exports = cuts;
Object.defineProperties(cuts, { word: { value: word }, sCut: { value: sCut }, turn: { value: turn }, hole: { value: hole } });
// The icon: a rounded square with the S cuts wrapped round the record's spindle hole
const tile = [[-122, -122, 44, 44, C], [122, -122, 44, 44, C], ...sCut(122, 25, 52, 102)];
Object.defineProperty(cuts, 'icon', { value: hs => [[...tile, ...turn(tile)], ...(hs ? [hole(hs)] : [])].map(p => d(trace(p))).join('') });
if (require.main === module) {
  const save = (n, box, path) => { for (const [t, f] of [['black', '#0a0a0a'], ['white', '#ffffff']]) require('fs').writeFileSync(`${__dirname}/../../sabr-${n}-${t}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" fill="${f}" role="img" aria-label="SABR"><path fill-rule="evenodd" d="${path}"/></svg>\n`); };
  save('wordmark', '0 0 ' + cuts.final.size.join(' '), cuts.final.path);
  save('icon', '-122 -122 244 244', cuts.icon(14));
}
