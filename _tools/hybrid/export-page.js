// Run in the local preview's page (needs the temporary window.__DBG hook and _tools receiver on 127.0.0.1:8799).
// Exports the current finish's fixed deck (S_*) and live shadow casters (C_*) as glTF, plus bump maps and scene.json.
(async () => {
const D = __DBG, { THREE } = D, pre = D.finish === 'white' ? 'w_' : '', sfx = D.finish === 'white' ? '_white' : '';
D.setPlate(false);
const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
D.setPlate(false); // everything below runs in one task, before a frame can turn the plate back on
const post = async (name, data) => (await fetch('http://127.0.0.1:8799/', { method: 'POST', body: JSON.stringify({ name, data }) })).text();
const under = (o, l) => { for (let p = o; p; p = p.parent) if (l.includes(p)) return true; return false };
const visible = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true };
const imgURL = img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); return c.toDataURL('image/png') };
D.deck.updateMatrixWorld(true); const out = new THREE.Scene(), mm = new Map(), bumps = new Map(); let ns = 0, nc = 0;
const conv = m => { if (mm.has(m)) return mm.get(m); const c = m.clone(); c.onBeforeCompile = () => {}; c.userData = {};
  if (m.bumpMap && m.bumpMap.image) { let f = bumps.get(m.bumpMap.image); if (!f) { f = pre + 'bump_' + bumps.size + '.png'; bumps.set(m.bumpMap.image, f) }
    c.userData = { bump: f, bumpScale: m.bumpScale, rep: [m.bumpMap.repeat.x, m.bumpMap.repeat.y], off: [m.bumpMap.offset.x, m.bumpMap.offset.y] }; c.bumpMap = null }
  c.name = (m.name || 'm') + '_' + mm.size; mm.set(m, c); return c };
D.deck.traverse(o => { if (!o.isMesh || !visible(o) || under(o, D.MOVERS)) return; const ms = [].concat(o.material);
  if (ms.some(m => m.isShadowMaterial || m.isMeshBasicMaterial || m.isShaderMaterial || m.isPointsMaterial)) return;
  const caster = under(o, D.SPINNERS); const c = new THREE.Mesh(o.geometry, Array.isArray(o.material) ? o.material.map(conv) : conv(o.material));
  c.applyMatrix4(o.matrixWorld); c.name = (caster ? 'C_' : 'S_') + (caster ? nc++ : ns++); out.add(c) });
const glb = new Uint8Array(await new GLTFExporter().parseAsync(out, { binary: true, maxTextureSize: 4096 }));
let s = ''; for (let i = 0; i < glb.length; i += 0x8000) s += String.fromCharCode.apply(null, glb.subarray(i, i + 0x8000));
await post('deck' + sfx + '.glb', 'data:model/gltf-binary;base64,' + btoa(s)); for (const [img, f] of bumps) await post(f, imgURL(img));
const wr = D.wrap.getBoundingClientRect(), V = {}; for (const k in D.views) { const v = D.views[k]; V[k] = { pos: v.pos.toArray(), look: v.look.toArray(), fov: v.fov, lite: v.lite } }
const desc = { aspect: wr.width / wr.height, views: V, ENVK: D.ENVK, HDR_ROT: D.HDR_ROT, HDR_KEY: D.HDR_KEY, HDR_SCRIM: D.HDR_SCRIM, FLOOR: D.FLOOR,
  key: { color: D.key.color.toArray() }, fill: { color: D.fill.color.toArray(), pos: D.fill.position.toArray() }, rim: { color: D.rimL.color.toArray(), pos: D.rimL.position.toArray(), i: D.rimL.intensity },
  panels: [{ w: 8, h: 5.2, i: D.HDR_KEY, col: new THREE.Color(0xfff0da).toArray(), pos: [-4.5, 5.5, 4] }, { w: 16, h: 11, i: D.HDR_SCRIM, col: new THREE.Color(0xf4f1ea).toArray(), pos: [0, 9.5, .5] }], finish: D.finish };
await post('scene' + sfx + '.json', 'data:application/json;base64,' + btoa(JSON.stringify(desc)));
console.log('exported', D.finish, ns, 'static', nc, 'casters');
})();
