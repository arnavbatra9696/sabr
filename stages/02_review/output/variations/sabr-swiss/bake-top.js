/* node bake-top.js  ->  open http://127.0.0.1:8769/?demo=1&deck=1 and start a record; it renders SABR's own 3D deck from straight above, in layers,
   and writes remote/deck/{deck,record,arm}_{white,black}.webp. 1000 x 780 units, the same units as the arm geometry in site/index.html.
   The arm sits in a 1000 x 1000 square with its pivot in the middle, at angle phiAt(.5). */
const h=require('http'),fs=require('fs'),path=require('path'),HERE=__dirname,SITE=path.resolve(HERE,'../../../../../site'),OUT=path.join(HERE,'remote/deck');
fs.mkdirSync(OUT,{recursive:true});
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.css':'text/css'};
const HOOK=`
window.BAKE=async()=>{const PX=1.6,wait=ms=>new Promise(r=>setTimeout(r,ms)),out={};
  const floor=scene.children.filter(o=>o!==deck&&!o.isLight&&!o.isLightTarget&&o.type!=='Object3D').map(o=>[o,o.visible]);
  /* switched on: strobe lamp, 33 and 8% lights, speed at 33, volume at 7.5 */
  spKnob.rotation.y=40*deg;asKnob.rotation.y=-45*deg;lens.material.emissiveIntensity=1.15;strobeU.value=.72;lamp.getWorldPosition(lampW.value);leds.s33.material.emissiveIntensity=1.3;leds.t8.material.emissiveIntensity=2;
  slCap.position.set(slTop.x,0,slBot.z+(slTop.z-slBot.z)*.75);slAo.position.set(slTop.x,.003,slCap.position.z);
  const ex=renderer.toneMappingExposure;renderer.toneMappingExposure=window.BAKE_EX||1.6;
  const shot=async(name,cx,cz,w,h,show)=>{const c=new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,100);c.up.set(0,0,-1);c.position.set(cx+deck.position.x,40,cz);c.lookAt(cx+deck.position.x,0,cz);c.updateMatrixWorld();
    const pr=renderer.getPixelRatio(),sz=renderer.getSize(new THREE.Vector2());renderer.setPixelRatio(1);renderer.setSize(w*100*PX*2,h*100*PX*2,false);
    show();renderer.shadowMap.needsUpdate=true;renderer.render(scene,c);
    const k=document.createElement('canvas');k.width=w*100*PX;k.height=h*100*PX;const x=k.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,0,0,k.width,k.height);
    renderer.setPixelRatio(pr);renderer.setSize(sz.x,sz.y,false);
    const b=await new Promise(r=>k.toBlob(r,'image/webp',.9));await fetch('/__bake/'+name,{method:'POST',body:b});out[name]=b.size};
  setPlate(false);for(const c of CTL)if(c.shown){c.shown=false;c.meshes.forEach(o=>o.material=o.userData.mat)}
  const fl=[...deck.children],only=l=>()=>{floor.forEach(([o])=>o.visible=false);needleMk.visible=needleLine.visible=false;played.visible=false;fl.forEach(o=>o.visible=l(o))};
  const yaw=armYaw.rotation.y,pit=armPitch.rotation.z;armYaw.rotation.y=-phiAt(.5)*deg;armPitch.rotation.z=0;
  const F=window.BAKE_FIN;
  await shot('deck_'+F,0,0,10,7.8,only(o=>o!==armYaw&&o!==recGroup));
  await shot('record_'+F,PC.x,PC.z,6.4,6.4,only(o=>o===recGroup));
  await shot('arm_'+F,PV.x,PV.z,10,10,only(o=>o===armYaw));
  armYaw.rotation.y=yaw;armPitch.rotation.z=pit;fl.forEach(o=>o.visible=true);floor.forEach(([o,v])=>o.visible=v);renderer.shadowMap.needsUpdate=true;dirty=true;renderer.toneMappingExposure=ex;
  return JSON.stringify({out,phi:phiAt(.5),rest:REST,phi0:phiAt(0),phi1:phiAt(1)})};
requestAnimationFrame(frame);
}`;
h.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';if(p.includes('..')){r.writeHead(404);return r.end()}
  if(p.startsWith('/__bake/')&&/^[a-z_]+$/.test(p.slice(8))){const b=[];q.on('data',c=>b.push(c)).on('end',()=>{fs.writeFileSync(path.join(OUT,p.slice(8)+'.webp'),Buffer.concat(b));r.end('ok')});return}
  fs.readFile(SITE+p,(e,d)=>{if(e){r.writeHead(404);return r.end()}
    if(p==='/deck3d.js'){let s=d.toString();const n=s.length;s=s.replace(/i<70;i\+\+/,'i<0;i++').replace(/i<9;i\+\+/,'i<0;i++').replace(/requestAnimationFrame\(frame\);\s*\}\s*$/,()=>HOOK);if(s.length<n+500)throw new Error('deck3d.js changed: hook not placed');d=s}
    r.writeHead(200,{'Content-Type':T[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});r.end(d)})
}).listen(8769,'127.0.0.1',()=>console.log('bake: http://127.0.0.1:8769/?demo=1'));
