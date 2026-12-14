/* Cover palette harness (stages/02_review). Compares the glow/accent colour picker old vs new, cover by cover.
   Paste into the pane (http://127.0.0.1:8765/?demo=1) via javascript_tool, keeping it across reloads:
     sessionStorage.setItem('__ph', <this file's text>); eval(sessionStorage.getItem('__ph'))
   then:  const R = await paletteHarness();      // overlay grid + report ({rows, summary})
          paletteHarness.close();                // remove the overlay
   Options: paletteHarness({n:32, real:true, synth:true})
   Extractors are pluggable: window.palOld(img) (defined here, a copy of accentFrom() + orb shades() as of p191) and
   window.palNew(img) (define it before running). Both take a loaded HTMLImageElement and return
   {accent:'css colour', glow:['css colour', ... up to 4]} synchronously. If palNew is missing only the old column shows.
   Report per cover: accent contrast on the dark (#12100e) and light (#efe8da) page, glow hue spread (max OKLCH hue
   distance among chromatic glow colours) and fidelity (mean OKLab ΔE from each glow colour to the nearest of the cover's
   three k-means colours; lower = the glow looks more like the cover). */
(() => {
  const DARK = '#12100e', LIGHT = '#efe8da';
  /* ---- colour helpers ---- */
  const cvs = document.createElement('canvas'); cvs.width = cvs.height = 1; const cx = cvs.getContext('2d', { willReadFrequently: true });
  const toRGB = css => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = css; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]] };
  const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4) };
  const lum = ([r, g, b]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
  const contrast = (a, b) => { const x = lum(toRGB(a)), y = lum(toRGB(b)); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };
  const oklab = ([r, g, b]) => { r = lin(r); g = lin(g); b = lin(b);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s] };
  const fromOklab = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    const g = x => { x = x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055; return Math.round(Math.min(1, Math.max(0, x)) * 255) };
    return [g(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), g(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), g(-.0041960863 * l - .7034186147 * m + 1.707614701 * s)] };
  const lch = lab => { const C = Math.hypot(lab[1], lab[2]); let h = Math.atan2(lab[2], lab[1]) * 180 / Math.PI; if (h < 0) h += 360; return [lab[0], C, h] };
  const dE = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const hex = ([r, g, b]) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  window.palUtil = { toRGB, contrast, oklab, fromOklab, lch, dE, hex, lum };

  /* ---- the old picker: accentFrom() (index.html p168/p172) + the orb's shades() (p164), dark page ---- */
  window.palOld = img => {
    const N = 32, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, N, N);
    const d = x.getImageData(0, 0, N, N).data, B = Array.from({ length: 24 }, () => ({ w: 0, r: 0, g: 0, b: 0 })); let cn = 0;
    for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255, sat = mx ? (mx - mn) / mx : 0;
      if (v < .12 || sat < .12) continue;
      let h = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; h = (h * 60 + 360) % 360;
      const skin = h > 8 && h < 45 && sat > .15 && sat < .62 && v > .3;
      const w = sat * sat * (.35 + v) * (skin ? .3 : 1), k = B[Math.floor(h / 15) % 24]; k.w += w; k.r += r * w; k.g += g * w; k.b += b * w; if (sat > .18 && v > .18) cn++ }
    let best = null; B.forEach((k, i) => { const n = k.w + .5 * (B[(i + 23) % 24].w + B[(i + 1) % 24].w); if (k.w && (!best || n > best.n)) best = { n, k } });
    let col = '#efebe4';
    if (best && cn > N * N * .02) { const k = best.k, r = k.r / k.w, g = k.g / k.w, b = k.b / k.w, mx = Math.max(r, g, b), mn = Math.min(r, g, b), dd = mx - mn;
      let h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h = (h * 60 + 360) % 360;
      const l = (mx + mn) / 510, s = dd / (255 - Math.abs(mx + mn - 255));
      col = 'hsl(' + Math.round(h) + ',' + Math.round(Math.min(.85, Math.max(.5, s)) * 100) + '%,' + Math.round(Math.min(.68, Math.max(.56, l + .12)) * 100) + '%)' }
    /* shades(): orb mode, HUE [-20,20,-8,10], LIT [0,.05,-.04,.03]; white stays white */
    const acc = toRGB(col).map(v => v / 255), [r, g, b] = acc, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dd = mx - mn;
    const wht = mx > .5 ? Math.max(0, (mn / mx - .6) / .4) : 0;
    const s = (dd ? dd / (1 - Math.abs(2 * l - 1)) : 0) * (1 - .9 * wht); let h = 0;
    if (dd) { h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h *= 60; if (h < 0) h += 360 }
    const H = [-20, 20, -8, 10], Lt = [0, .05, -.04, .03], glow = [];
    for (let i = 0; i < 4; i++) { const hh = (h + H[i] + 360) % 360, ll = Math.min(.8, Math.max(.25, l + Lt[i])), c = (1 - Math.abs(2 * ll - 1)) * s, X = c * (1 - Math.abs((hh / 60) % 2 - 1)), m0 = ll - c / 2;
      const k = Math.floor(hh / 60), [R, G, Bb] = [[c, X, 0], [X, c, 0], [0, c, X], [0, X, c], [X, 0, c], [c, 0, X]][k % 6];
      glow.push(hex([R + m0, G + m0, Bb + m0].map(v => Math.round(v * 255)))) }
    return { accent: col, glow } };

  /* ---- the cover's own top colours: OKLab k-means, k=3, on 32x32 (deterministic init: farthest-point) ---- */
  function coverKmeans(img, k = 3) {
    const N = 32, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, N, N);
    const d = x.getImageData(0, 0, N, N).data, P = []; for (let i = 0; i < d.length; i += 4) P.push(oklab([d[i], d[i + 1], d[i + 2]]));
    const C = [P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length, a[2] + p[2] / P.length], [0, 0, 0])];
    while (C.length < k) { let bi = 0, bd = -1; P.forEach((p, i) => { const m = Math.min(...C.map(q => dE(p, q))); if (m > bd) { bd = m; bi = i } }); C.push(P[bi].slice()) }
    let cnt = [];
    for (let it = 0; it < 12; it++) { const S = C.map(() => [0, 0, 0]); cnt = C.map(() => 0);
      for (const p of P) { let bj = 0, bd = 1e9; C.forEach((q, j) => { const e = dE(p, q); if (e < bd) { bd = e; bj = j } }); S[bj][0] += p[0]; S[bj][1] += p[1]; S[bj][2] += p[2]; cnt[bj]++ }
      C.forEach((q, j) => { if (cnt[j]) { q[0] = S[j][0] / cnt[j]; q[1] = S[j][1] / cnt[j]; q[2] = S[j][2] / cnt[j] } }) }
    return C.map((q, j) => ({ lab: q, share: cnt[j] / P.length })).sort((a, b) => b.share - a.share) }

  const hueSpread = glow => { const H = glow.map(c => lch(oklab(toRGB(c)))).filter(p => p[1] > .03).map(p => p[2]); let m = 0;
    for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) { const d = Math.abs(H[i] - H[j]); m = Math.max(m, Math.min(d, 360 - d)) } return Math.round(m) };
  const fidelity = (glow, km) => { const g = glow.map(c => oklab(toRGB(c))); return +(g.reduce((s, p) => s + Math.min(...km.map(q => dE(p, q.lab))), 0) / g.length).toFixed(3) };

  /* ---- synthetic stress covers ---- */
  function synth() {
    const mk = (name, draw) => { const c = document.createElement('canvas'); c.width = c.height = 300; const x = c.getContext('2d'); draw(x); return { name, url: c.toDataURL('image/png') } };
    const noise = (x, f) => { const im = x.getImageData(0, 0, 300, 300), d = im.data; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < d.length; i += 4) { const px = (i / 4) % 300, py = Math.floor(i / 1200), v = 128 + 90 * Math.sin(px / 23) * Math.cos(py / 31) + 40 * (rnd() - .5); f(d, i, Math.max(0, Math.min(255, v))) } x.putImageData(im, 0, 0) };
    return [
      mk('synth: black-and-white photo', x => noise(x, (d, i, v) => { d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255 })),
      mk('synth: sepia near-mono', x => noise(x, (d, i, v) => { d[i] = Math.min(255, v * 1.07 + 8); d[i + 1] = v * .93; d[i + 2] = v * .78; d[i + 3] = 255 })),
      mk('synth: grey + 3% red logo', x => { x.fillStyle = '#8a8a88'; x.fillRect(0, 0, 300, 300); x.fillStyle = '#6f6f6d'; x.fillRect(0, 180, 300, 120); x.fillStyle = '#e0141e'; x.fillRect(120, 120, 52, 52) }),
      mk('synth: teal | orange split', x => { x.fillStyle = '#138a8a'; x.fillRect(0, 0, 150, 300); x.fillStyle = '#f07a1a'; x.fillRect(150, 0, 150, 300) }),
      mk('synth: portrait (skin + blue)', x => { x.fillStyle = '#2a2520'; x.fillRect(0, 0, 300, 300); const g = x.createRadialGradient(150, 140, 10, 150, 150, 120); g.addColorStop(0, '#e8b48e'); g.addColorStop(1, '#b97a55'); x.fillStyle = g; x.beginPath(); x.ellipse(150, 150, 95, 120, 0, 0, 7); x.fill(); x.fillStyle = '#1f5fd0'; x.fillRect(0, 262, 300, 38) }),
      mk('synth: very dark, dim purple', x => { x.fillStyle = '#0b0910'; x.fillRect(0, 0, 300, 300); const g = x.createRadialGradient(170, 120, 5, 170, 120, 150); g.addColorStop(0, '#3b2152'); g.addColorStop(1, '#0b0910'); x.fillStyle = g; x.fillRect(0, 0, 300, 300) })
    ] }

  const load = url => new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
    const t = setTimeout(() => res(null), 8000); im.onload = () => { clearTimeout(t); res(im) }; im.onerror = () => { clearTimeout(t); res(null) }; im.src = url });
  const tainted = im => { try { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 2, 2); x.getImageData(0, 0, 1, 1); return false } catch { return true } };

  /* the glow preview: four soft orbs, additive over the dark page, laid out like orb mode */
  function glowCanvas(glow) {
    const c = document.createElement('canvas'); c.width = 220; c.height = 90; const x = c.getContext('2d'); x.fillStyle = DARK; x.fillRect(0, 0, 220, 90);
    x.globalCompositeOperation = 'lighter'; const pos = [[80, 40, 46], [140, 38, 44], [92, 62, 40], [128, 62, 36]];
    glow.slice(0, 4).forEach((col, i) => { const [r, g, b] = toRGB(col), [px, py, rad] = pos[i % 4], gr = x.createRadialGradient(px, py, 0, px, py, rad * 1.3);
      gr.addColorStop(0, `rgba(${r},${g},${b},.75)`); gr.addColorStop(.5, `rgba(${r},${g},${b},.32)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = gr; x.fillRect(0, 0, 220, 90) });
    return c }

  let ov = null;
  window.paletteHarness = async (opts = {}) => {
    const n = opts.n || 32, set = [];
    if (opts.real !== false) {
      const j = await fetch('assets/demo.json').then(r => r.json()).catch(() => null), seen = new Set(), all = [];
      if (j) for (const [id, a] of Object.entries(j.albums || {})) if (a.cover && /i\.scdn\.co/.test(a.cover) && !seen.has(a.cover)) { seen.add(a.cover); all.push({ name: (a.name || id) + ' — ' + (a.artist || ''), url: a.cover }) }
      const step = Math.max(1, Math.floor(all.length / n)); for (let i = 0; i < all.length && set.length < n; i += step) set.push(all[i]) }
    if (opts.synth !== false) set.push(...synth());
    const rows = []; let corsOK = null;
    for (const c of set) {
      const im = await load(c.url); if (!im) { rows.push({ name: c.name, error: 'load failed' }); continue }
      if (tainted(im)) { if (!c.url.startsWith('data:')) corsOK = false; rows.push({ name: c.name, error: 'tainted (no CORS)' }); continue }
      if (!c.url.startsWith('data:')) corsOK = corsOK !== false;
      const km = coverKmeans(im), row = { name: c.name, url: c.url, img: im, cover3: km.map(q => hex(fromOklab(q.lab)) + ' ' + Math.round(q.share * 100) + '%') };
      for (const [k, f] of [['old', window.palOld], ['new', window.palNew]]) { if (typeof f !== 'function') continue;
        try { const p = f(im); row[k] = { accent: p.accent, contrastDark: +contrast(p.accent, DARK).toFixed(2), contrastLight: +contrast(p.accent, LIGHT).toFixed(2), glow: p.glow, hueSpread: hueSpread(p.glow), fidelity: fidelity(p.glow, km) } }
        catch (e) { row[k] = { error: String(e) } } }
      rows.push(row) }
    const ok = rows.filter(r => !r.error), sum = k => { const R = ok.filter(r => r[k] && !r[k].error); if (!R.length) return null; const m = a => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3);
      return { n: R.length, meanFidelity: m(R.map(r => r[k].fidelity)), meanHueSpread: m(R.map(r => r[k].hueSpread)), minContrastDark: Math.min(...R.map(r => r[k].contrastDark)), minContrastLight: Math.min(...R.map(r => r[k].contrastLight)),
        under45Dark: R.filter(r => r[k].contrastDark < 4.5).length, under3Light: R.filter(r => r[k].contrastLight < 3).length } };
    const summary = { covers: rows.length, failed: rows.filter(r => r.error).length, scdnCORS: corsOK, old: sum('old'), new: sum('new') };
    render(rows, summary);
    const report = { rows: rows.map(({ img, ...r }) => r), summary }; window.__palReport = report; return report };

  function render(rows, summary) {
    window.paletteHarness.close(); ov = document.createElement('div'); ov.id = '__palH';
    ov.style.cssText = `position:fixed;inset:0;z-index:99999;overflow:auto;background:${DARK};color:#efe8da;font:12px/1.35 system-ui,sans-serif;padding:14px 18px`;
    const has = k => rows.some(r => r[k]);
    const head = document.createElement('div'); head.style.cssText = 'display:flex;gap:16px;align-items:center;margin-bottom:10px;position:sticky;top:-14px;padding:8px 0;z-index:1;background:inherit';
    const sm = k => summary[k] ? `${k}: fidelity ${summary[k].meanFidelity} · hue spread ${summary[k].meanHueSpread}° · min contrast ${summary[k].minContrastDark}/${summary[k].minContrastLight} · <4.5 dark ${summary[k].under45Dark} · <3 light ${summary[k].under3Light}` : '';
    head.innerHTML = `<b>Cover palette harness</b><span style="opacity:.75">${[sm('old'), sm('new')].filter(Boolean).join('  |  ')}</span>`;
    const tg = document.createElement('button'); tg.textContent = 'Light page'; tg.style.cssText = 'margin-left:auto;padding:4px 10px;border-radius:6px;border:1px solid #6665;background:#2a2622;color:#efe8da;cursor:pointer';
    const cl = document.createElement('button'); cl.textContent = 'Close'; cl.style.cssText = tg.style.cssText; cl.onclick = () => window.paletteHarness.close();
    let light = false; tg.onclick = () => { light = !light; tg.textContent = light ? 'Dark page' : 'Light page'; ov.querySelectorAll('.pbg').forEach(e => e.style.background = light ? LIGHT : DARK); ov.querySelectorAll('.pcr').forEach(e => e.textContent = e.dataset[light ? 'l' : 'd']) };
    head.append(tg, cl); ov.append(head);
    const grid = document.createElement('div'); grid.style.cssText = `display:grid;grid-template-columns:64px 220px ${has('old') ? '1fr' : ''} ${has('new') ? '1fr' : ''};gap:6px 14px;align-items:center`;
    const H = t => { const e = document.createElement('div'); e.style.cssText = 'opacity:.6;font-size:11px'; e.textContent = t; return e };
    grid.append(H('cover'), H('cover k-means (top 3)')); if (has('old')) grid.append(H('old: accent / glow')); if (has('new')) grid.append(H('new: accent / glow'));
    for (const r of rows) {
      const th = document.createElement('div'); th.style.cssText = 'width:64px;height:64px;background:#222 center/cover';
      if (r.url) th.style.backgroundImage = `url("${r.url}")`; grid.append(th);
      const info = document.createElement('div'); info.style.cssText = 'font-size:11px;overflow:hidden';
      info.innerHTML = `<div style="white-space:nowrap;text-overflow:ellipsis;overflow:hidden" title="${(r.name || '').replace(/"/g, '')}">${r.name}</div>` + (r.error ? `<div style="color:#f77">${r.error}</div>` : `<div style="display:flex;gap:3px;margin-top:4px">${r.cover3.map(s => `<span title="${s}" style="flex:1;height:16px;background:${s.split(' ')[0]}"></span>`).join('')}</div><div style="opacity:.6;margin-top:2px">${r.cover3.map(s => s.split(' ')[1]).join(' · ')}</div>`);
      grid.append(info);
      for (const k of ['old', 'new']) { if (!has(k)) continue; const cell = document.createElement('div'); cell.style.cssText = 'display:flex;gap:10px;align-items:center';
        const p = r[k]; if (!p || p.error) { cell.textContent = p?.error || ''; grid.append(cell); continue }
        const sw = document.createElement('div'); sw.className = 'pbg'; sw.style.cssText = `background:${DARK};padding:8px 10px;border-radius:6px;border:1px solid #fff1;min-width:150px`;
        sw.innerHTML = `<div style="color:${p.accent};font-weight:600;font-size:13px">Side A · Track 3</div><div style="display:flex;gap:6px;align-items:center;margin-top:4px"><span style="width:14px;height:14px;border-radius:3px;background:${p.accent}"></span><span class="pcr" data-d="${p.contrastDark}:1 on dark" data-l="${p.contrastLight}:1 on light" style="color:#999;font-size:11px">${p.contrastDark}:1 on dark</span></div>`;
        const gl = glowCanvas(p.glow); gl.style.cssText = 'border-radius:6px';
        const mt = document.createElement('div'); mt.style.cssText = 'font-size:11px;opacity:.75'; mt.innerHTML = `fid ${p.fidelity}<br>spread ${p.hueSpread}°<br><span style="display:inline-flex;gap:2px">${p.glow.map(c => `<i style="width:10px;height:10px;background:${c};display:inline-block"></i>`).join('')}</span>`;
        cell.append(sw, gl, mt); grid.append(cell) } }
    ov.append(grid); document.body.append(ov) }
  window.paletteHarness.close = () => { document.getElementById('__palH')?.remove(); ov = null };
})();
'paletteHarness ready';
