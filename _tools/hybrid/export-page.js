// Run in the local preview's page (needs the temporary window.__DBG hook and the receiver on 127.0.0.1:8799).
// Exports the current finish: fixed deck (S_*), live shadow casters (C_*), controls at rest (S_* for one-state
// controls, D_<ctl>_* for multi-state ones) and every state of the multi-state controls (K_<ctl>_<i>_*),
// plus the bump maps glTF can't carry and scene.json.
(async () => {
const D = __DBG, { THREE } = D, white = D.finish === 'white', pre = white ? 'w_' : '', sfx = white ? '_white' : '', deg = Math.PI / 180;
D.setPlate(false);
const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
D.setPlate(false); // everything below runs in one task, before a frame can move anything again
const post = async (name, data) => (await fetch('http://127.0.0.1:8799/', { method: 'POST', body: JSON.stringify({ name, data }) })).text();
const under = (o, l) => { for (let p = o; p; p = p.parent) if (l.includes(p)) return true; return false };
const visible = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true };
const imgURL = img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); return c.toDataURL('image/png') };
const out = new THREE.Scene(), mm = new Map(), bumps = new Map(); let ns = 0, nc = 0, nk = 0;
const conv = m => { if (mm.has(m)) return mm.get(m); const c = m.clone(); c.onBeforeCompile = () => {}; c.userData = {};
  if (m.bumpMap && m.bumpMap.image) { let f = bumps.get(m.bumpMap.image); if (!f) { f = pre + 'bump_' + bumps.size + '.png'; bumps.set(m.bumpMap.image, f) }
    c.userData = { bump: f, bumpScale: m.bumpScale, rep: [m.bumpMap.repeat.x, m.bumpMap.repeat.y], off: [m.bumpMap.offset.x, m.bumpMap.offset.y] }; c.bumpMap = null }
  c.name = (m.name || 'm') + '_' + mm.size; mm.set(m, c); return c };
const skip = o => [].concat(o.material).some(m => m.isShadowMaterial || m.isMeshBasicMaterial || m.isShaderMaterial || m.isPointsMaterial);
const add = (o, name) => { const c = new THREE.Mesh(o.geometry, Array.isArray(o.material) ? o.material.map(conv) : conv(o.material)); c.applyMatrix4(o.matrixWorld); c.name = name; out.add(c) };
const CTLG = D.CTL.map(c => c.g);
// every control at rest: keys up, speed at 33, anti-skate at its first position
const rest = { start: g => g.position.y = 0, tempo: g => g.position.y = 0, speed: g => g.rotation.y = 40 * deg, as: g => g.rotation.y = 135 * deg };
for (const c of D.CTL) rest[c.k](c.g);
D.deck.updateMatrixWorld(true);
D.deck.traverse(o => { if (!o.isMesh || !visible(o) || under(o, D.MOVERS) || skip(o)) return;
  const c = D.CTL.find(c => under(o, [c.g]));
  // keys (c.key) leave the plate: E_ parts only cast shadows there; dials keep a visible rest copy (D_)
  if (c) { add(o, c.n > 1 ? (c.key ? 'E_' : 'D_') + c.k + '_' + nk++ : 'S_' + ns++); return }
  const caster = under(o, D.SPINNERS); add(o, (caster ? 'C_' : 'S_') + (caster ? nc++ : ns++)) });
// the anti-skate dial at each of its 13 positions (0 to 3 in quarters; the page turns it -(-135 + a*.25*90) degrees)
const asc = D.CTL.find(c => c.k === 'as');
for (let i = 0; i < asc.n; i++) { asc.g.rotation.y = -(-135 + i * .25 * 90) * deg; asc.g.updateMatrixWorld(true); let n = 0;
  asc.g.traverse(o => { if (o.isMesh && !skip(o)) add(o, 'K_as_' + i + '_' + n++) }) }
asc.g.rotation.y = 135 * deg;
// p187: each key up (0) and held fully down (1); the page sinks the cap .05 at full travel
for (const c of D.CTL.filter(c => c.key)) { for (let i = 0; i < c.n; i++) { c.g.position.y = -.05 * i; c.g.updateMatrixWorld(true); let n = 0;
  c.g.traverse(o => { if (o.isMesh && !skip(o)) add(o, 'K_' + c.k + '_' + i + '_' + n++) }) } c.g.position.y = 0 }
const glb = new Uint8Array(await new GLTFExporter().parseAsync(out, { binary: true, maxTextureSize: 4096 }));
let s = ''; for (let i = 0; i < glb.length; i += 0x8000) s += String.fromCharCode.apply(null, glb.subarray(i, i + 0x8000));
await post('deck' + sfx + '.glb', 'data:model/gltf-binary;base64,' + btoa(s)); for (const [img, f] of bumps) await post(f, imgURL(img));
const wr = D.wrap.getBoundingClientRect(), V = {}; for (const k in D.views) { const v = D.views[k]; V[k] = { pos: v.pos.toArray(), look: v.look.toArray(), fov: v.fov, lite: v.lite } }
const desc = { aspect: wr.width / wr.height, views: V, ENVK: D.ENVK, HDR_ROT: D.HDR_ROT, HDR_KEY: D.HDR_KEY, HDR_SCRIM: D.HDR_SCRIM, FLOOR: D.FLOOR,
  key: { color: D.key.color.toArray() }, fill: { color: D.fill.color.toArray(), pos: D.fill.position.toArray() }, rim: { color: D.rimL.color.toArray(), pos: D.rimL.position.toArray(), i: D.rimL.intensity },
  panels: [{ w: 8, h: 5.2, i: D.HDR_KEY, col: new THREE.Color(0xfff0da).toArray(), pos: [-4.5, 5.5, 4] }, { w: 16, h: 11, i: D.HDR_SCRIM, col: new THREE.Color(0xf4f1ea).toArray(), pos: [0, 9.5, .5] }], finish: D.finish };
await post('scene' + sfx + '.json', 'data:application/json;base64,' + btoa(JSON.stringify(desc)));
window.__exported = D.finish + ': ' + ns + ' static, ' + nc + ' casters, ' + nk + ' anti-skate rest parts, ' + (glb.length / 1e6).toFixed(1) + ' MB';
console.log(window.__exported);
})();
