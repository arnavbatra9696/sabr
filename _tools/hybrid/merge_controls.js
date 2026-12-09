// node merge_controls.js <render_out_dir> <site/assets/plates>: copies plates and control atlases, writes controls.json
const fs=require('fs'),path=require('path');const [src,dst]=process.argv.slice(2);const out={views:{}};
for(const f of fs.readdirSync(src)){
  if(/^(persp|iso|top)_(black|white)\.webp$/.test(f)||/^ctl_.*\.webp$/.test(f))fs.copyFileSync(path.join(src,f),path.join(dst,f));
  const m=f.match(/^ctl_(\w+_\w+)\.json$/);if(!m)continue;const j=JSON.parse(fs.readFileSync(path.join(src,f)));
  out.W=j.W;out.H=j.H;out.views[m[1]]={atlas:j.atlas,AW:j.AW,AH:j.AH,ctl:j.ctl}}
fs.writeFileSync(path.join(dst,'controls.json'),JSON.stringify(out));console.log(Object.keys(out.views).join(' '));
