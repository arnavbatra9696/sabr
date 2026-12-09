// Run in the local preview's page (needs the temporary window.__DBG hook and the receiver on 127.0.0.1:8799).
// Exports the current finish for render_plate.py:
//   S_*  the fixed deck, in the plate (round platter parts too, with their plateMat: the band without its dots)
//   C_*  live parts that only cast shadows in the plate (the slipmat)
//   D_<ctl>_*  a control whose rest copy is in the plate (the anti-skate dial)
//   E_<ctl>_*  a control kept out of the plate but casting its shadow there (keys, lamp lens, LEDs, record)
//   K_<ctl>_<i>_*  every state of every control, posed by the page's CTL[].pose(i)
// Movers (arm, slider cap) are not in the plate at all. Plus the bump maps glTF can't carry and scene.json (p188).
(async () => {
const D = __DBG, { THREE } = D, white = D.finish === 'white', pre = white ? 'w_' : '', sfx = white ? '_white' : '';
const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
D.setPlate(false); // everything below runs in one task, before a frame can move anything again
const post = async (name, data) => (await fetch('http://127.0.0.1:8799/', { method: 'POST', body: JSON.stringify({ name, data }) })).text();
const under = (o, l) => { for (let p = o; p; p = p.parent) if (l.includes(p)) return true; return false };
const visible = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true };
const imgURL = img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); return c.toDataURL('image/png') };
const out = new THREE.Scene(), mm = new Map(), bumps = new Map(); let ns = 0, nc = 0, ne = 0, nk = 0;
// emissive is baked per state: the same material lights up in one state and not in another, so K_ parts get their own copy
const conv = (m, own) => { if (!own && mm.has(m)) return mm.get(m); const c = m.clone(); c.onBeforeCompile = () => {}; c.userData = {};
  if (m.bumpMap && m.bumpMap.image) { let f = bumps.get(m.bumpMap.image); if (!f) { f = pre + 'bump_' + bumps.size + '.png'; bumps.set(m.bumpMap.image, f) }
    c.userData = { bump: f, bumpScale: m.bumpScale, rep: [m.bumpMap.repeat.x, m.bumpMap.repeat.y], off: [m.bumpMap.offset.x, m.bumpMap.offset.y] }; c.bumpMap = null }
  if (c.emissive && c.emissiveIntensity !== undefined) { const I = m.emissiveIntensity; if (I <= 1) { c.emissive.multiplyScalar(I); c.emissiveIntensity = 1 } }
  c.name = (m.name || 'm') + '_' + (own ? 'k' + nk : mm.size); if (!own) mm.set(m, c); return c };
const skip = o => !o.isMesh || o.userData.plateOnly || o.userData.liveAlways || [].concat(o.material).some(m => m.isShadowMaterial || m.isMeshBasicMaterial || m.isShaderMaterial || m.isPointsMaterial);
const matOf = o => o.userData.plateMat || o.material;
const add = (o, name, own) => { const m = matOf(o), c = new THREE.Mesh(o.geometry, Array.isArray(m) ? m.map(x => conv(x, own)) : conv(m, own)); c.applyMatrix4(o.matrixWorld); c.name = name; out.add(c) };
for (const c of D.CTL) c.pose(0);
D.deck.updateMatrixWorld(true);
D.deck.traverse(o => { if (skip(o) || !visible(o)) return;
  const c = D.CTL.find(c => under(o, c.gs));
  if (c) { if (c.live) return; add(o, c.inPlate ? 'S_' + ns++ : (c.k === 'as' ? 'D_' : 'E_') + c.k + '_' + ne++); return }
  if (under(o, D.MOVERS)) return;
  if (o.userData.plateFixed) { add(o, 'S_' + ns++); return }
  const caster = under(o, D.SPINNERS); add(o, (caster ? 'C_' : 'S_') + (caster ? nc++ : ns++)) });
// every state of every control that has frames
const lights = {}, lensW = new THREE.Vector3();
for (const c of D.CTL) { if (c.inPlate) continue;
  for (let i = 0; i < c.n; i++) { c.pose(i); D.deck.updateMatrixWorld(true); let n = 0;
    for (const g of c.gs) g.traverse(o => { if (!skip(o) && visible(o)) { add(o, 'K_' + c.k + '_' + i + '_' + n++, true); nk++ } });
    if (c.k === 'L' && (i & 1)) { D.lens.getWorldPosition(lensW); (lights.L ??= {})[i] = [{ pos: [lensW.x, lensW.y + .06, lensW.z], col: [1, .16, .06], w: 1.6, r: .06 }] } }
  c.pose(0) }
const glb = new Uint8Array(await new GLTFExporter().parseAsync(out, { binary: true, maxTextureSize: 4096 }));
let s = ''; for (let i = 0; i < glb.length; i += 0x8000) s += String.fromCharCode.apply(null, glb.subarray(i, i + 0x8000));
await post('deck' + sfx + '.glb', 'data:model/gltf-binary;base64,' + btoa(s)); for (const [img, f] of bumps) await post(f, imgURL(img));
const wr = D.wrap.getBoundingClientRect(), V = {}; for (const k in D.views) { const v = D.views[k]; V[k] = { pos: v.pos.toArray(), look: v.look.toArray(), fov: v.fov, lite: v.lite } }
const ctl = {}; for (const c of D.CTL) if (!c.inPlate) ctl[c.k] = { pad: c.pad, n: c.n, z: c.z };
const desc = { aspect: wr.width / wr.height, views: V, ENVK: D.ENVK, HDR_ROT: D.HDR_ROT, HDR_KEY: D.HDR_KEY, HDR_SCRIM: D.HDR_SCRIM, FLOOR: D.FLOOR,
  key: { color: D.key.color.toArray() }, fill: { color: D.fill.color.toArray(), pos: D.fill.position.toArray() }, rim: { color: D.rimL.color.toArray(), pos: D.rimL.position.toArray(), i: D.rimL.intensity },
  panels: [{ w: 8, h: 5.2, i: D.HDR_KEY, col: new THREE.Color(0xfff0da).toArray(), pos: [-4.5, 5.5, 4] }, { w: 16, h: 11, i: D.HDR_SCRIM, col: new THREE.Color(0xf4f1ea).toArray(), pos: [0, 9.5, .5] }],
  finish: D.finish, ctl, ctlBg: ['rec'], ctlLights: lights };
await post('scene' + sfx + '.json', 'data:application/json;base64,' + btoa(JSON.stringify(desc)));
window.__exported = D.finish + ': ' + ns + ' static, ' + nc + ' casters, ' + ne + ' kept-out parts, ' + nk + ' state parts, ' + (glb.length / 1e6).toFixed(1) + ' MB';
console.log(window.__exported);
})();
