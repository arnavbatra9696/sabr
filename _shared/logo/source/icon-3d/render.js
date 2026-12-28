// Renders the marks as physical objects: a height map from exact distances to the outline, lit like a studio shot.
// Run: node render.js [size] [look number]   Writes PNGs next to this file.
// Final icons: node render.js 1402 final-rounded   and   node render.js 1024 final-square   (each makes the light and the dark one),
// and node render.js 1024 final-bleed. No dependencies.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), M = require('./marks.js'), CUTS = require('./cuts.js'), WORD = require('../g-wordmark/word.js');
const OUT = +process.argv[2] || 512, SS = 2, N = OUT * SS;
const { min, max, abs, sqrt, hypot, exp, cos, sin, atan2, pow, PI, floor } = Math;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, st = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const lin = h => [1, 3, 5].map(i => pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)), mix = (a, b, t) => a + (b - a) * t;
let TILE = .365, TALL = .365, RAD = .165; // half width and corner radius of the tile, as shares of the picture

function polys(m) {
  return (m.segs || M.segs(m)).map(c => { const p = []; let l;
    for (const s of c) { if (s[0] !== 'C') p.push(l = [s[1], s[2]]); else { const [, a, b, e, f, g, h] = s, [x, y] = l;
      for (let i = 1; i <= 24; i++) { const t = i / 24, u = 1 - t; p.push([u*u*u*x + 3*u*u*t*a + 3*u*t*t*e + t*t*t*g, u*u*u*y + 3*u*u*t*b + 3*u*t*t*f + t*t*t*h]); } l = [g, h]; } }
    return p; });
}
// signed distance to the mark (inside positive), in shares of the picture
function field(m, width) {
  const [sw, sh] = m.size || [M.SIZE, M.SIZE], k = width / sw, o = .5 - width / 2, oy = .5 - sh * k / 2, E = [], f = new Float32Array(N * N);
  for (const p of polys(m)) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (hypot(a[0]-b[0], a[1]-b[1]) > 1e-6) E.push([o + a[0]*k, oy + a[1]*k, o + b[0]*k, oy + b[1]*k]); });
  for (let j = 0; j < N; j++) { const Y = (j + .5) / N, row = E.filter(e => max(e[1], e[3]) > Y - .06 && min(e[1], e[3]) < Y + .06); for (let i = 0; i < N; i++) {
    const x = (i + .5) / N, y = Y; let d = 9, c = false;
    if (x < o - .1 || x > 1.1 - o || y < oy - .1 || y > 1.1 - oy) { f[j*N+i] = -.1; continue; }
    for (const [ax, ay, bx, by] of row) {
      const dx = bx - ax, dy = by - ay, t = cl(((x-ax)*dx + (y-ay)*dy) / (dx*dx + dy*dy)), ex = x - ax - t*dx, ey = y - ay - t*dy, q = ex*ex + ey*ey;
      if (q < d) d = q;
      if ((ay > y) !== (by > y) && x < ax + (y - ay) * dx / dy) c = !c;
    }
    f[j*N+i] = (c ? 1 : -1) * sqrt(d);
  } }
  return f;
}
// the same for a machined disc: B is the solid stock (used for the well), F is what is left after the cuts
function machined(m, k) {
  const F = new Float32Array(N * N), B = new Float32Array(N * N), seg = (x, y, a, b) => { const dx = b[0]-a[0], dy = b[1]-a[1], t = cl(((x-a[0])*dx + (y-a[1])*dy) / (dx*dx + dy*dy || 1)); const u = x-a[0]-t*dx, v = y-a[1]-t*dy; return sqrt(u*u + v*v); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = ((i+.5)/N - .5) / k, y = ((j+.5)/N - .5) / k; let b = -1e3, own = 0;
    if (abs(x) > 150 || abs(y) > 150) { F[j*N+i] = B[j*N+i] = -.1; continue; }
    for (const [w, p] of m.solid.entries()) { let d = 1e9, c = false; p.forEach((a, n) => { const e = p[(n+1) % p.length]; d = min(d, seg(x, y, a, e)); if ((a[1] > y) !== (e[1] > y) && x < a[0] + (y-a[1])*(e[0]-a[0])/(e[1]-a[1])) c = !c; }); if (!c) d = -d; if (d > b) { b = d; own = w; } }
    if (m.inset) b -= m.inset;
    if (m.round) b = m.round - hypot(max(abs(x) - 122 + m.round, 0), max(abs(y) - 122 + m.round, 0));
    let f = b; for (const c of m.cuts) for (let n = 1; n < c.length; n++) f = min(f, seg(x, y, c[n-1], c[n]) - (c.w || m.w)/2);
    const h = m.holes[own]; f = min(f, hypot(x-h[0], y-h[1]) - m.hole);
    B[j*N+i] = b * k; F[j*N+i] = f * k;
  }
  return [F, B];
}
const tileSDF = (x, y) => { const a = abs(x - .5) - TILE + RAD, b = abs(y - .5) - TALL + RAD; return -(hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - RAD); };
const round = (d, w, h) => { const t = 1 - cl(d / w); return h * (1 - t * t * t); }; // eases into the flat top with no visible crease
// studio: dark room, one broad softbox overhead, a strip at the left, a warm floor.
// GREY takes all colour out of the lights: the final icons use it, so phone tints start from pure grey.
let GREY = false;
function env(x, y, z, rough) {
  const e = .06 + rough * .5;
  const top = st(.18 - e, .18 + e, -y) * st(-.95 - e, -.95 + e, y + .02 - 0) * (1 - st(.62, .62 + e, abs(x + .15)));
  const strip = st(.5 - e, .5 + e, -x) * (1 - st(.5, .5 + e, abs(y - .1)));
  const floor_ = st(.35, 1, y);
  const base = .05 + .1 * (1 - y) / 2 + .1 * z * rough, s = 1 / (1 + rough * 1.6);
  if (GREY) return Array(3).fill(base + (1.88*top + .9*strip)*s + .2*floor_);
  return [base + (1.9*top + .9*strip)*s + .34*floor_, base + (1.86*top + .9*strip)*s + .24*floor_, base + (1.8*top + .95*strip)*s + .17*floor_];
}
// o: mark, width, tile & face {color, metal, rough}, bevel, height, bevelWidth, sink, grooves, brushed, lit
function render(name, o) {
  GREY = !!o.grey; [TILE, TALL, RAD] = o.plate || [.365, .365, .165];
  const cut = CUTS[o.cut], k0 = .0025 * (o.scale || 1), [F, B] = cut ? machined(cut, k0) : [field(o.word ? WORD[o.word] : M.marks[o.mark], o.width)], H = new Float32Array(N * N), T = new Float32Array(N * N), px = 1 / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const q = j*N+i, x = (i+.5)/N, y = (j+.5)/N, t = T[q] = o.outline ? B[q] + cut.inset * k0 : tileSDF(x, y), d = F[q];
    let h = t > 0 ? round(t, o.tileBevel || .06, .03) : 0;
    if (t > 0) {
      if (o.well) { const r = hypot(x-.5, y-.5), w = o.well; h -= .012 * st(w + .006, w - .002, r); }
      if (B && !o.flush) h -= .012 * st(-.016, -.009, B[q]);
      if (cut && cut.slot) { const [a, b, sy, w] = cut.slot, X = (x-.5)/k0, Y = (y-.5)/k0, e = (w/2 - hypot(max(a + w/2 - X, X - b + w/2, 0), Y - sy)) * k0; h = min(h, .03 - .04 * st(-.002, .006, e)); }
      if (d > 0) h += o.chisel ? min(d, o.bevelWidth) * o.height / o.bevelWidth : round(d, o.bevelWidth, o.height);
      if ((o.grooves || (o.face2 && y > .5)) && d > o.bevelWidth) { const r = hypot(x-.5, y-.5); if (r > .085 && r < o.width/2 - .012) h += .00035 * sin(r * 2 * PI / .0062) * st(0, .006, d - o.bevelWidth); }
    }
    if (o.label && d > 0) h -= .006 * exp(-(((hypot(x-.5, y-.5) - o.label.r * k0) / .0035) ** 2)); // seam round the label
    H[q] = h;
  }
  const at = (i, j) => H[cl(j, 0, N-1)*N + cl(i, 0, N-1)], hdr = new Float32Array(N*N*3), bg = lin('#F1EEE6');
  const L = [-.42, -.62, .66];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const q = j*N+i, x = (i+.5)/N, y = (j+.5)/N, t = T[q], d = F[q], cov = cl(t / px + .5); let c = [0, 0, 0];
    // page and the tile's own shadow
    const s1 = st(-.075, .03, tileSDF(x - .004, y - .04)), s2 = st(-.018, .01, tileSDF(x, y - .008)), sh = (1 - .5*s1) * (1 - .45*s2);
    const page = bg.map((v, k) => v * mix([.62,.58,.55][k], 1, sh) * mix(.35, 1, sh));
    if (cov > 0) {
      const e = 2, nx0 = -(at(i+e, j) - at(i-e, j)) / (2*e*px), ny0 = -(at(i, j+e) - at(i, j-e)) / (2*e*px);
      const l = 1 / hypot(nx0, ny0, 1), nx = nx0*l, ny = ny0*l, nz = l;
      const on = cl(d / px + .5), r0 = hypot(x-.5, y-.5), m = on > .5 && o.label && r0 < o.label.r * k0 ? o.label : on > .5 ? (o.face2 && y > .5 ? o.face2 : o.face) : o.tile, col = m.color;
      // cast shadow and soft contact shade
      let lit = 1; const h0 = H[q];
      for (let k = 1; k <= 26; k++) { const s = k * .0024, hh = at(floor(i + L[0]/L[2]*s*N), floor(j + L[1]/L[2]*s*N)); lit = min(lit, 1 - cl((hh - h0 - s) / (.004 + s*.25))); }
      const ao = d <= 0 ? 1 - .5 * exp(d / .012) : 1;
      const rx = 2*nz*nx, ry = 2*nz*ny, rz = 2*nz*nz - 1;
      let R = env(rx, ry, rz, m.rough);
      if (m.brushed) { // turned metal: light gathers in fans round the centre, like a record under a lamp
        let ho = [0, 0], tw = 0; if (cut && cut.solid.length > 1) { const n = (o.cut === 'sides' ? x > .5 : y > .5) ? 1 : 0; ho = cut.holes[n]; tw = n * .75; } else if (cut) ho = cut.holes[0];
        else if (o.word) { const m2 = WORD[o.word], kk = o.width / m2.size[0], u = (x - .5 + o.width / 2) / kk; let n = 0; m2.at.forEach((a, i) => { if (abs(u - a) < abs(u - m2.at[n])) n = i; }); ho = [(m2.at[n] * kk - o.width / 2) / k0, 0]; }
        const X = x - .5 - ho[0]*k0, Y = y - .5 - ho[1]*k0, a = atan2(Y, X) + tw, r = hypot(X, Y), fan = (pow(abs(cos(a + .95)), 14) * 1.15 + pow(abs(cos(a - .5)), 26) * .5) * (o.fan || 1);
        const flat = st(.9, .995, nz), g = 1 + .05 * sin(r*2300) + .05 * sin(r*4100 + 1);
        // pressed grooves: fine rings, broken by a smooth gap between tracks
        let gr = 1; if (o.rings && m === o.face && r > o.rings[0]*k0 && r < o.rings[1]*k0) { const u = (r/k0 - o.rings[0]) / (o.rings[1] - o.rings[0]) * o.rings[2], w = abs(u % 1 - .5) * 2; gr = w > .86 ? 1.25 : .62 + .34 * sin(r / k0 * 2 * PI / 3.1); }
        R = R.map(v => mix(v, (.2 + fan) * g * gr, flat * (m.brushed)));
      }
      const fr = pow(1 - cl(nz), 4), diff = max(0, nx*L[0] + ny*L[1] + nz*L[2]) * (.35 + .65*lit) * ao, amb = (.24 + .14 * (1 - ny) / 2) * ao;
      c = col.map((v, k) => { const f0 = m.metal ? v : .045, f = f0 + (1 - f0) * fr; return (m.metal ? 0 : v * (diff*1.05 + amb)) + R[k] * f * (m.metal ? 1.15 : m.gloss || 1) * (.4 + .6*lit) * ao; });
      if (cut && cut.slot && d <= 0) { const [a, b, sy, w] = cut.slot, X = (x-.5)/k0, Y = (y-.5)/k0, e = (w/2 - hypot(max(a + w/2 - X, X - b + w/2, 0), Y - sy)) * k0; c = c.map(v => mix(v, .006, st(.004, .009, e))); }
      if (o.lit) { // warm lamp behind the record, showing through the cuts and round the rim
        const r = hypot(x-.5, y-.5), R0 = o.width/2, w = lin('#FF8A2B');
        const core = d <= 0 && r < R0 ? 1 : 0, halo = r >= R0 ? exp(-(r - R0) / .03) * .1 : d > 0 ? exp(-d / .007) * .3 : 0;
        const g = core ? .62 + .7 * st(0, .017, -d) : halo; c = c.map((v, k) => v * (core ? .15 : 1) + w[k] * g + (core ? [.3,.16,.05][k] * st(.004, .017, -d) : 0));
      }
    }
    for (let k = 0; k < 3; k++) hdr[q*3+k] = mix(page[k], c[k], cov);
  }
  const tone = v => { v = max(0, v); const u = v < .7 ? v : .7 + .3 * (1 - exp(-(v - .7) / .3)); return pow(u, 1 / 2.2) * 255; };
  // crop: keep only the tile, with everything outside it clear
  const Z = o.crop || OUT, off = (OUT - Z) >> 1, ch = o.crop ? 4 : 3, raw = Buffer.alloc(Z * (Z*ch + 1));
  for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) for (let k = 0; k < ch; k++) { let s = 0, w = 0;
    for (let a = 0; a < SS; a++) for (let b = 0; b < SS; b++) { const q = ((j+off)*SS+a)*N + (i+off)*SS+b, cv = o.crop ? cl(T[q] * N + .5) : 1; if (k < 3) { s += tone(hdr[q*3+k]) * cv; w += cv; } else { s += cv * 255; w = SS*SS; } }
    raw[j*(Z*ch+1) + 1 + i*ch + k] = w ? cl(s / w + .5, 0, 255) : 0; }
  const crc = b => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; };
  const chunk = (t, b) => { const z = Buffer.concat([Buffer.from(t), b]), o = Buffer.alloc(b.length + 12); o.writeUInt32BE(b.length); z.copy(o, 4); o.writeUInt32BE(crc(z), b.length + 8); return o; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(Z); ih.writeUInt32BE(Z, 4); ih[8] = 8; ih[9] = o.crop ? 6 : 2;
  fs.writeFileSync(path.join(__dirname, (o.as || name) + '.png'), Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
const c = lin, night = { color: c('#100f16'), rough: .55, gloss: .7 }, graphite = { color: c('#8a8a8e').map(v => v * .5), metal: 1, rough: .8 };
const S = { mark: 'sdisc', width: .5 }, W = { width: .43 };
const looks = {
  '1-s-record-lamp': { ...S, tile: night, face: { color: c('#EE6A1C'), rough: .25, gloss: 1.5 }, bevelWidth: .036, height: .026 },
  '2-s-record-steel': { ...S, well: .262, tile: graphite, face: { color: c('#d9d8d6'), metal: 1, rough: .35, brushed: 1 }, bevelWidth: .007, height: .012 },
  '3-s-record-lit': { ...S, tile: { color: c('#100f16'), rough: .55, gloss: .7 }, face: { color: c('#141318'), rough: .3, gloss: 1.6 }, bevelWidth: .006, height: .014, grooves: 1, lit: 1 },
  '4-half-bone': { mark: 'half', ...W, tile: night, face: { color: c('#ECE6DA'), rough: .4 }, bevelWidth: .02, height: .02 },
  '5-s-record-bone': { ...S, tile: { color: c('#EE6A1C'), rough: .45 }, face: { color: c('#ECE6DA'), rough: .4 }, bevelWidth: .036, height: .024 },
  '6-blocks-lamp': { mark: 'blocks', ...W, tile: night, face: { color: c('#EE6A1C'), rough: .25, gloss: 1.5 }, bevelWidth: .018, height: .02 },
};
const steel = { tile: graphite, face: looks['2-s-record-steel'].face, bevelWidth: .007, height: .012 };
Object.assign(looks, {
  'a-sides': { cut: 'sides', scale: .82, ...steel }, 'b-slide': { cut: 'slide', scale: .82, ...steel }, 'c-drop': { cut: 'drop', scale: 1.1, flush: 1, ...steel, height: .016 },
  'd-path': { cut: 'path', ...steel }, 'e-halves': { cut: 'halves', ...steel, face2: looks['3-s-record-lit'].face }, 'f-tile': { cut: 'tile', scale: 1.1, flush: 1, ...steel },
});
const orange = { color: c('#EE6A1C'), rough: .3, gloss: 1.3 }, vinyl = { color: c('#0c0b10'), rough: .3, gloss: 2.6, brushed: 1 }, T = { scale: 1.1, flush: 1, ...steel };
// one flat base under the plate: the grooves, the spindle hole and the border are the same colour at the same height
const GREYS = { grey: 1, fan: 1.1, tileBevel: .007, tile: { color: c('#8a8a8a').map(v => v * .26), metal: 1, rough: .8 }, face: { ...steel.face, color: c('#dcdcdc') } };
const DARK = { face: { ...GREYS.face, color: GREYS.face.color.map(v => v * .13) }, tile: { color: c('#989898'), rough: .6, gloss: .3 } }; // dark steel on a mid grey base
const SQUARE = { cut: 'icon', scale: 1.508, plate: [.7, .7, .1], bevelWidth: .0096, height: .0164 }; // border inside the square; the phone rounds the corners
Object.assign(looks, {
  'g-wrap': { ...T, cut: 'wrap' }, 'h-label': { ...T, cut: 'label', label: { r: 35, ...orange } }, 'i-grooves': { ...T, cut: 'grooves', rings: [24, 112, 4] },
  'n-icon': { ...T, cut: 'wrap2' },
  // GREYS: colourless steel over a darker base, so the S holds in dark, clear and tinted home screens
  // the final icons: rounded with a clear background, square for home screens, and steel to every edge for round masks
  'final-rounded': { ...T, ...GREYS, cut: 'icon', outline: 1, crop: 1024, as: '../../sabr-icon-steel' },
  'final-rounded-dark': { ...T, ...GREYS, ...DARK, cut: 'icon', outline: 1, crop: 1024, as: '../../sabr-icon-steel-dark' },
  'final-square': { ...T, ...GREYS, ...SQUARE, as: '../../sabr-icon-steel-square' },
  'final-square-dark': { ...T, ...GREYS, ...DARK, ...SQUARE, as: '../../sabr-icon-steel-square-dark' },
  'final-bleed': { ...T, ...GREYS, cut: 'bleed', scale: 400 / 244, plate: [.7, .7, .1], bevelWidth: .0096, height: .0164, as: '../../sabr-icon-steel-bleed' },
  'j-inlay': { ...T, cut: 'inlay' }, 'k-vinyl': { ...T, cut: 'label', tile: orange, face: vinyl, rings: [38, 116, 4], label: { r: 35, ...steel.face } },
  'l-wrap-label': { ...T, cut: 'wraplabel', rings: [44, 114, 3], label: { r: 38, ...orange } },
});
for (const n in looks) if (!process.argv[3] || n.startsWith(process.argv[3])) render(n, looks[n]);
