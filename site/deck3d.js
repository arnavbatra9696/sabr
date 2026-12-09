/* analog: a real-time 3D turntable (three.js).
   It reads the same playback state the SVG deck uses (recAngle, armPhi, lift, motor, vol, ...)
   and drives the same actions (startStop, toggleNeedle, setVol). Every control has a small
   physical model: switch travel with an actuation point, dials with detents and momentum,
   a slider with static friction and a centre notch, a damped cue lever. */
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const wrap=document.querySelector('.deckwrap');
const gl=(()=>{try{return !!document.createElement('canvas').getContext('webgl2')}catch{return false}})();
/* wait (briefly) for the font so the printed legends are drawn in Space Grotesk, not a fallback */
if(wrap&&gl&&localStorage.getItem('ftb:deck')!=='svg')Promise.race([Promise.all(['500 10px "Space Grotesk"','600 40px "Space Grotesk"','bold 30px "Space Grotesk"'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,1500))]).catch(()=>{}).then(init);

function init(){
/* ---------- renderer, scene, camera ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(2.5,Math.max(devicePixelRatio,1)*1.75)); /* p175: a frame costs ~1.5 ms, so there is room to supersample a little more */ // a little supersampling keeps the thin bevel highlight from breaking into dashes
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.AgXToneMapping;renderer.toneMappingExposure=1.05; /* p121: AgX kept; less exposure and ambient, more key = more contrast, less wash */ /* AgX: softer highlight roll-off, deeper blacks than ACES */
/* p181: reading each shader's error log on first use made the driver finish linking on the main thread (1.3 s of the stall). The shaders are fixed and known good; ?gldebug turns the check back on */
renderer.debug.checkShaderErrors=/[?&]gldebug/.test(location.search);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
let dirty=true; // set when a texture or the canvas size changes
const cv=renderer.domElement;cv.className='deckgl';cv.style.opacity=0;wrap.prepend(cv);
/* p181: the CSS deck stays up until every shader has compiled in the background (see reveal), so nothing freezes and nothing flashes */

const scene=new THREE.Scene();
const pm=new THREE.PMREMGenerator(renderer);
/* a product-photo studio instead of a generic room: a big warm softbox above-left (where the key light is),
   a tall strip on the right that draws one long highlight down the rim, a cool strip behind for edge light */
/* p178: with hdr, a real photographed studio (Poly Haven studio_small_09, CC0: a white cyc and two octaboxes) wraps the deck, and only the
   key softbox and the overhead scrim stay on top of it, so the key highlight still lines up with the key light's shadows */
function studioEnv(hdr){
  const s=new THREE.Scene();
  if(hdr){const sp=new THREE.Mesh(new THREE.SphereGeometry(30,96,48),new THREE.MeshBasicMaterial({map:hdr,side:THREE.BackSide}));sp.rotation.y=HDR_ROT;s.add(sp)}
  else s.add(new THREE.Mesh(new THREE.BoxGeometry(24,12,24),new THREE.MeshBasicMaterial({color:0x0c0b0a,side:THREE.BackSide})));
  /* p175: each light is a real softbox: a bright diffuser with a hot centre and edges that roll off, not a flat card,
     so its reflection in the plinth, the platter and the knobs has a believable falloff instead of a hard-edged rectangle */
  const soft=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,256,256);
    x.filter='blur(14px)';x.fillStyle='#bdbdbd';x.beginPath();x.roundRect(26,26,204,204,28);x.fill();
    x.filter='blur(30px)';const g=x.createRadialGradient(128,118,0,128,128,110);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
  const panel=(w,h,i,col,pos,map=soft)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,color:new THREE.Color(col).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(...pos);m.lookAt(0,0,0);s.add(m)};
  if(hdr){panel(8,5.2,HDR_KEY,0xfff0da,[-4.5,5.5,4]);panel(16,11,HDR_SCRIM,0xf4f1ea,[0,9.5,.5]);return pm.fromScene(s,.006,.1,100,{size:512}).texture}
  panel(8,5.2,6.4,0xfff0da,[-4.5,5.5,4]);     /* key softbox, above-left, where the key light is */
  panel(1.4,9.5,4.6,0xffffff,[9,1.5,-1]);     /* strip right: one long highlight down the rim */
  panel(13,1.6,2.8,0xdbe6ff,[0,2.5,-10]);     /* cool strip behind: edge light */
  panel(6,6,1.2,0xffe4c4,[2,5.8,-2]);         /* warm fill */
  panel(16,11,.55,0xf4f1ea,[0,9.5,.5]);       /* a big overhead scrim: the wide, even sheen across flat tops */
  panel(22,22,.14,0x3b342d,[0,-5.5,0],null);  /* floor bounce: a little warm light back up into undersides */
  return pm.fromScene(s,.008,.1,100,{size:512}).texture;
}
/* tuning for the photographed studio: rotation (radians), the two kept panels, and an overall scale on each view's env level */
const HDR_ROT=Math.PI,HDR_KEY=3.2,HDR_SCRIM=.3;let ENVK=1;
scene.environmentIntensity=.85;
/* p181: one environment, built once: the photographed studio, or the drawn one if the HDRI fails or is slow (4 s). Building both cost a second PMREM pass */
let hdrTex=null,envDone;const envReady=new Promise(r=>envDone=r);
const useHdr=()=>{if(!hdrTex)return;const old=scene.environment;scene.environment=studioEnv(hdrTex);old?.dispose?.();ENVK=.7;scene.environmentIntensity=lite.env*ENVK;dirty=true;envDone()};
const useDrawn=()=>{if(scene.environment)return;scene.environment=studioEnv();envDone()};
new RGBELoader().load('assets/env/studio_small_09_1k.hdr',t=>{hdrTex=t;useHdr()},undefined,useDrawn);setTimeout(useDrawn,4000);
const cam=new THREE.PerspectiveCamera(28,1,.1,240);


const key=new THREE.DirectionalLight(0xfff3e2,1.7);key.position.set(-5,11,6);key.castShadow=true;
key.shadow.mapSize.set(4096,4096);Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:30});key.shadow.bias=-.0004;key.shadow.normalBias=.02;
scene.add(key);
const fill=new THREE.DirectionalLight(0xdfe8ff,.35);fill.position.set(6,5,-4);scene.add(fill);
/* p175: a cool rim light low behind the deck traces the back edges of the plinth, the arm and the knobs, so they separate from the dark ground */
const rimL=new THREE.DirectionalLight(0xdfe7ff,.55);rimL.position.set(3,4,-10);scene.add(rimL);
/* p113: a pool of light on the floor, like a product shot on a dark sweep. Without it the floor is as dark as the shadows and the deck looks pasted on */
/* p179: the floor. Real LP120 feet are tall turned cylinders (~25 mm, about half the plinth); they were 4 mm here, so the floor moves down */
const FLOOR=-1.36;
const pool=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),g=x.createRadialGradient(256,256,0,256,256,256);
  g.addColorStop(0,'rgba(60,53,44,.42)');g.addColorStop(.45,'rgba(44,39,33,.24)');g.addColorStop(.8,'rgba(28,25,22,.06)');g.addColorStop(1,'rgba(20,18,16,0)');x.fillStyle=g;x.fillRect(0,0,512,512);
  /* p177: additive, so it only ever adds light. As a normal blend it laid a grey-brown film over the glow behind the canvas */
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(13,10),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.rotation.x=-Math.PI/2;m.position.set(-.3,FLOOR-.005,.2);m.renderOrder=-2;return m})();scene.add(pool);
/* a wide, very soft drop shadow, thrown away from the key light (which sits front-left, high) */
/* p177: pulled in under the deck and feathered wider. Offset .55/.45 it showed as a dark band down the right and back edges over the glow */
const drop=(()=>{const c=document.createElement('canvas');c.width=640;c.height=540;const x=c.getContext('2d');x.filter='blur(64px)';x.fillStyle='rgba(0,0,0,.9)';x.beginPath();x.roundRect(144,130,352,280,70);x.fill();
  const t=new THREE.CanvasTexture(c);const m=new THREE.Mesh(new THREE.PlaneGeometry(14.9,13.1),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.5,depthWrite:false,color:0}));
  m.rotation.x=-Math.PI/2;m.position.set(.22,FLOOR,-.15);m.renderOrder=-1;return m})();scene.add(drop);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.ShadowMaterial({opacity:.42}));
ground.rotation.x=-Math.PI/2;ground.position.y=FLOOR;ground.receiveShadow=true;scene.add(ground);
/* p177: the key light's own shadow on the floor has a crisp edge that read as a hard dark band beside the deck over the glow; the
   feathered drop and the contact shadow ground the deck on their own, so the floor no longer takes the shadow map */
ground.visible=false;
/* a baked contact shadow: the dark band right under the plinth that a shadow map is too soft to draw */
const contact=(()=>{const c=document.createElement('canvas');c.width=512;c.height=400;const x=c.getContext('2d');x.filter='blur(18px)';x.fillStyle='#000';x.beginPath();x.roundRect(46,40,420,320,30);x.fill();
  const t=new THREE.CanvasTexture(c);const m=new THREE.Mesh(new THREE.PlaneGeometry(11.7,9.6),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.75,depthWrite:false,color:0}));
  m.rotation.x=-Math.PI/2;m.position.y=FLOOR+.005;return m})();scene.add(contact);

/* svg units -> world: 100 svg units = 1 world unit, deck centred */
const W=(x,y)=>new THREE.Vector3((x-500)/100,0,(y-390)/100);
const deg=Math.PI/180;
const deck=new THREE.Group();deck.position.x=.2;scene.add(deck);
const RX=-40; /* p125: right control column offset, svg units */

/* ---------- helpers ---------- */
const MAXANI=renderer.capabilities.getMaxAnisotropy();
function canvasTex(w,h,draw,{srgb=true,repeat}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);
  const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=MAXANI;
  if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat)}
  t.userData.canvas=c;return t;
}
/* p156: ink printed on a part (no paper behind it). Redrawn once the brand font has loaded */
const inkTexs=[];
function inkTex(t,w,h,fs,col='rgba(34,32,28,.92)'){const tx=canvasTex(w,h,()=>{});tx.userData.col=col;tx.userData.draw=()=>{const x=tx.userData.canvas.getContext('2d');x.clearRect(0,0,w,h);
    x.fillStyle=tx.userData.col;x.font=`600 ${fs}px "Space Grotesk",Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,w/2,h/2+fs*.06);tx.needsUpdate=true;dirty=true};
  tx.userData.draw();inkTexs.push(tx);return tx}
document.fonts?.ready.then(()=>inkTexs.forEach(t=>t.userData.draw()));
/* plinth: a fine powder-coat grain (two scales of noise, softened) used for both bump and roughness */
const noise=canvasTex(1024,1024,(x,w,h)=>{const d=x.createImageData(w,h);const co=new Float32Array(128*128).map(()=>Math.random());
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*4,c=co[((j>>3)%128)*128+((i>>3)%128)],v=112+Math.random()*26+c*14;d.data[k]=d.data[k+1]=d.data[k+2]=v;d.data[k+3]=255}
  x.putImageData(d,0,0);x.filter='blur(.6px)';x.drawImage(x.canvas,0,0)},{srgb:false,repeat:[12,9]});
const peel=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#8080ff';x.fillRect(0,0,w,h);for(let i=0;i<900;i++){const px=Math.random()*w,py=Math.random()*h,r=3+Math.random()*7,
    g=x.createRadialGradient(px,py,0,px,py,r);const dx=Math.random()<.5?110:146,dy=Math.random()<.5?110:146;g.addColorStop(0,'rgba('+dx+','+dy+',255,.35)');g.addColorStop(1,'rgba(128,128,255,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}},{srgb:false,repeat:[6,4.5]});
const M={
  plinth:new THREE.MeshPhysicalMaterial({color:0x141312,roughness:.78,roughnessMap:noise,metalness:.05,clearcoat:.08,clearcoatRoughness:.6,bumpMap:noise,bumpScale:.62,clearcoatNormalMap:peel,clearcoatNormalScale:new THREE.Vector2(.35,.35),sheen:.25,sheenRoughness:.8,sheenColor:0x3a3632}),
  alu:new THREE.MeshPhysicalMaterial({color:0xcfccc5,metalness:1,roughness:.45,anisotropy:.7,envMapIntensity:.5}), /* lathe-turned: the highlight stretches around the circle */
  chrome:new THREE.MeshPhysicalMaterial({color:0xe6e5e1,metalness:1,roughness:.22}),
  black:new THREE.MeshPhysicalMaterial({color:0x111111,roughness:.45,metalness:.05,clearcoat:.3,clearcoatRoughness:.4}),
  satin:new THREE.MeshPhysicalMaterial({color:0x1c1b1a,roughness:.55,metalness:.05}),
  rubber:new THREE.MeshStandardMaterial({color:0x0b0b0b,roughness:.96,metalness:0}),
  btn:new THREE.MeshPhysicalMaterial({color:0xc4c0b7,roughness:.5,metalness:.05,clearcoat:.35,clearcoatRoughness:.35,bumpMap:noise,bumpScale:.18}),
  well:new THREE.MeshStandardMaterial({color:0x050505,roughness:.9}),
  red:new THREE.MeshPhysicalMaterial({color:0x9c2f1f,roughness:.35,clearcoat:.6}),
  /* p156: small hardware and the dark machined metal used for the arm, rest, cue and hinge parts */
  screw:new THREE.MeshPhysicalMaterial({color:0xc4c0b8,metalness:1,roughness:.28}),
  hsPlate:new THREE.MeshPhysicalMaterial({color:0x242321,metalness:.85,roughness:.34,anisotropy:.5,clearcoat:.2,clearcoatRoughness:.3}),
};
/* p175: turning marks for every lathe-turned aluminium part (lathe UVs run along the profile, so rows are rings) */
{const lt=canvasTex(8,2048,(x,w,h)=>{for(let j=0;j<h;j++){const v=226+Math.random()*29-(j%7===0?14:0);x.fillStyle='rgb('+(v|0)+','+(v|0)+','+(v|0)+')';x.fillRect(0,j,w,1)}},{srgb:false});
 M.alu.roughnessMap=lt;M.alu.roughness=.52}
const shadowy=o=>{o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});return o};
const tag=(o,ctrl)=>{o.traverse(m=>{m.userData.ctrl=ctrl});return o};
const mesh=(g,m,p)=>{const o=new THREE.Mesh(g,m);if(p)o.position.copy(p);return o};
/* p175: a knurled ring as geometry: a toothed outline (flat lands, V grooves) extruded with a small bevel so the ridges catch light
   on their edges. Y-up, centred; groups: 0 the faces, 1 the knurled wall */
function knurlGeo(r,h,n,d=.012,bev=.008){const s=new THREE.Shape(),P=n*6,ri=r-bev*.7;
  for(let i=0;i<=P;i++){const a=i/P*Math.PI*2,ph=(i%6)/6,g=ph<.5?0:Math.sin((ph-.5)*2*Math.PI);const rr=ri-d*Math.max(0,g);
    i?s.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):s.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}
  const g=new THREE.ExtrudeGeometry(s,{depth:h-bev*2,bevelEnabled:true,bevelThickness:bev,bevelSize:bev*.7,bevelSegments:3,curveSegments:1});
  g.rotateX(-Math.PI/2);g.center();g.computeVertexNormals();return g}
/* averaged normals keyed by position, so a bevelled extrusion shades as one curved surface */
function smoothN(g){const P=g.attributes.position,N=g.attributes.normal,acc=new Map(),key=i=>Math.round(P.getX(i)*1e4)+","+Math.round(P.getY(i)*1e4)+","+Math.round(P.getZ(i)*1e4);
  for(let i=0;i<P.count;i++){const k=key(i);const v=acc.get(k)||acc.set(k,new THREE.Vector3()).get(k);v.x+=N.getX(i);v.y+=N.getY(i);v.z+=N.getZ(i)}
  for(let i=0;i<P.count;i++){const v=acc.get(key(i)).clone().normalize();N.setXYZ(i,v.x,v.y,v.z)}N.needsUpdate=true;return g}
/* a turned part with rounded edges, a drop-in for CylinderGeometry(rTop,rBottom,h): real parts never have knife edges */
function bevCyl(rt,rb,h,seg=64,b){b=b??Math.min(.025,h*.3,rt*.25);const P=[[0,-h/2]];
  for(let i=0;i<=4;i++){const a=-Math.PI/2+i/4*Math.PI/2;P.push([rb-b+b*Math.cos(a),-h/2+b+b*Math.sin(a)])}
  for(let i=0;i<=4;i++){const a=i/4*Math.PI/2;P.push([rt-b+b*Math.cos(a),h/2-b+b*Math.sin(a)])}
  P.push([0,h/2]);return new THREE.LatheGeometry(P.map(([r,y])=>new THREE.Vector2(Math.max(0,r),y)),seg)}

/* ---------- plinth ---------- */
/* p111: an extruded rounded rectangle with a long, soft bevel. The rounded box pinched at its corners and stretched the grain
   across its edges; here the corners are true arcs, the bevel has many steps, and the grain keeps one density on every face */
const plinthGeo=(()=>{const W2=9.32,D2=7.52,H=.9,bs=.085,bt=.075,cr=.2,w=W2/2-bs,d=D2/2-bs,s=new THREE.Shape();
  s.moveTo(-w+cr,-d);s.lineTo(w-cr,-d);s.absarc(w-cr,-d+cr,cr,-Math.PI/2,0);s.lineTo(w,d-cr);s.absarc(w-cr,d-cr,cr,0,Math.PI/2);
  s.lineTo(-w+cr,d);s.absarc(-w+cr,d-cr,cr,Math.PI/2,Math.PI);s.lineTo(-w,-d+cr);s.absarc(-w+cr,-d+cr,cr,Math.PI,Math.PI*1.5);
  /* p183: the volume slot, cut through. Shape space: x = deck x + .2 (the plinth sits at -.2), y = -deck z */
  {const sx=(948+RX-500)/100+.2,z0=(FY-FH-390)/100-.12,z1=(FY-390)/100+.12,hw=.135,r=.125,h=new THREE.Path();
   h.moveTo(sx-hw,-z0-r);h.lineTo(sx-hw,-z1+r);h.absarc(sx,-z1+r,hw,Math.PI,Math.PI*2,false);h.lineTo(sx+hw,-z0-r);h.absarc(sx,-z0-r,hw,0,Math.PI,false);s.holes.push(h)}
  const g=new THREE.ExtrudeGeometry(s,{depth:H-bt*2,bevelEnabled:true,bevelThickness:bt,bevelSize:bs,bevelSegments:14,curveSegments:40});
  g.rotateX(-Math.PI/2);g.center();
  /* smooth normals: average every face normal that meets at a point, keyed by position, so the bevel shades as one curve */
  const P=g.attributes.position,N=g.attributes.normal,acc=new Map(),key=i=>Math.round(P.getX(i)*1e4)+','+Math.round(P.getY(i)*1e4)+','+Math.round(P.getZ(i)*1e4);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3();
  for(let i=0;i<P.count;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1);c.fromBufferAttribute(P,i+2);n.subVectors(c,b).cross(a.clone().sub(b));
    for(let j=0;j<3;j++){const k=key(i+j);const v=acc.get(k)||acc.set(k,new THREE.Vector3()).get(k);v.add(n)}}
  for(let i=0;i<P.count;i++){const v=acc.get(key(i)).clone().normalize();N.setXYZ(i,v.x,v.y,v.z)}N.needsUpdate=true;return g})();
/* the extrude's UVs are in world units, so the grain needs its own repeat: about 1.25 tiles per unit, as before */
const plinthNoise=noise.clone();plinthNoise.repeat.set(1.25,1.25);plinthNoise.needsUpdate=true;
const plinthPeel=peel.clone();plinthPeel.repeat.set(.62,.62);plinthPeel.needsUpdate=true;
/* p178: scanned surfaces (ambientCG, CC0), loaded after first paint; the drawn ones stand in until they arrive */
const texL=new THREE.TextureLoader();
function scanTex(url,rep){const t=texL.load(url,()=>{dirty=true});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=MAXANI;return t}
M.plinth.roughnessMap=plinthNoise;M.plinth.bumpMap=scanTex('assets/tex/plastic_h.webp',.8); /* Plastic011 relief: a real moulded/powder-coat grain */
M.plinth.clearcoatNormalMap=plinthPeel;
const plinth=mesh(plinthGeo,M.plinth);plinth.position.set(-.2,-.45,0);deck.add(plinth);
/* p156: isolation feet: a rubber pad on the floor, a turned metal collar above it with two cut grooves, rounded where they meet */
M.foot=new THREE.MeshPhysicalMaterial({color:0x2a2826,metalness:.85,roughness:.36,anisotropy:.6});
/* p179: each foot a turned cylinder the full height to the floor: a rubber pad, a body with a slight taper and a cut ring near the top, rounded where it meets the plinth */
const FT=-.9,F0=FLOOR;
const footRub=new THREE.LatheGeometry([[0,F0],[.54,F0],[.565,F0+.008],[.575,F0+.025],[.575,F0+.05],[0,F0+.05]].map(([r,y])=>new THREE.Vector2(r,y)),64);
const footCol=new THREE.LatheGeometry([[0,F0+.05],[.6,F0+.05],[.61,F0+.06],[.6,FT-.08],[.586,FT-.075],[.586,FT-.06],[.598,FT-.055],[.598,FT-.018],[.588,FT-.006],[.575,FT],[0,FT]].map(([r,y])=>new THREE.Vector2(r,y)),96);
[[-4.3,-3.2],[3.9,-3.2],[-4.3,3.2],[3.9,3.2]].forEach(([x,z])=>{const f=new THREE.Group();f.add(mesh(footRub,M.rubber),mesh(footCol,M.foot));f.position.set(x,0,z);deck.add(f)});
/* p156: dust-cover hinges: a moulded block with a turned barrel along its back edge and two screw heads on top */
[[150,14],[600,14]].forEach(([x,y])=>{const p=W(x+32,y+4);const hg=new THREE.Group();hg.position.set(p.x,.03,p.z-.02);deck.add(hg);
  hg.add(mesh(new RoundedBoxGeometry(.64,.12,.16,4,.035),M.satin));
  const bar=mesh(bevCyl(.05,.05,.6,32,.01),M.hsPlate);bar.rotation.z=Math.PI/2;bar.position.set(0,.02,-.07);hg.add(bar);
  [-.2,.2].forEach(dx=>{const s=mesh(bevCyl(.022,.022,.012,20,.004),M.screw);s.position.set(dx,.066,.02);hg.add(s)})});

/* printed graphics on the plinth: logo, model, control legends */
const logo=new Image();logo.src='assets/at-logo.svg';
/* p156: the legends are drawn once in svg units by paintLegends(). The big decal covers the deck at ~2 px a unit; the three dense
   clusters (speed, logo + model, the right column) get their own patches at 6-10 px a unit, so small type stays sharp up close.
   The big decal leaves those rectangles empty so nothing is printed twice */
/* printed ink: light on the black plinth, dark grey on the white one (applyFinish swaps these) */
const INK={legend:'#bdb8ad',logo:'#dcd9d2',a:.85,w:500};
const PATCHES=[{u0:8,v0:572,u1:152,v1:742,ppu:11},{u0:548,v0:700,u1:962,v1:760,ppu:10},{u0:858,v0:176,u1:962,v1:700,ppu:8}];
const decal=canvasTex(4096,3170,()=>{});
PATCHES.forEach(p=>{p.tex=canvasTex(Math.round((p.u1-p.u0)*p.ppu),Math.round((p.v1-p.v0)*p.ppu),()=>{})});
decal.userData.draw=()=>{
  const c=decal.userData.canvas,x=c.getContext('2d'),s=4096/1000;x.clearRect(0,0,c.width,c.height);
  x.save();x.scale(s,s);x.beginPath();x.rect(0,0,1000,800);PATCHES.forEach(p=>x.rect(p.u0,p.v0,p.u1-p.u0,p.v1-p.v0));x.clip('evenodd');paintLegends(x);x.restore();decal.needsUpdate=true;
  PATCHES.forEach(p=>{const pc=p.tex.userData.canvas,px=pc.getContext('2d');px.clearRect(0,0,pc.width,pc.height);px.save();px.scale(p.ppu,p.ppu);px.translate(-p.u0,-p.v0);paintLegends(px);px.restore();p.tex.needsUpdate=true});
  dirty=true;
};
function paintLegends(x){
  x.save();x.fillStyle=INK.legend;x.textBaseline='alphabetic';
  x.font=INK.w+' 10px "Space Grotesk",Arial,sans-serif';x.textAlign='right';x.globalAlpha=INK.a;x.fillText('AT-LP120XBT-USB',880+RX,748);
  x.textAlign='center';x.font=INK.w+' 8px "Space Grotesk",Arial,sans-serif';
  [['LIFT',868+RX,732],['VOLUME',948+RX,726],['ANTI-SKATE',944+RX,270],['SPEED',64,664],['TEMPO RANGE',936+RX,356]].forEach(([t,a,b])=>x.fillText(t,a,b));
  for(let i=0;i<=10;i++){const y=690-i*29;x.fillRect((i%5?931:927)+RX,y-.5,i%5?7:11,1);x.fillRect(958+RX,y-.5,i%5?7:11,1)}
  x.font=INK.w+' 8px "Space Grotesk",Arial,sans-serif';x.textAlign='left';[0,5,10].forEach(v=>x.fillText(v,912+RX,690-v*29+3));
  for(let v=0;v<=3;v++){const a=(-135+v*90-90)*deg;x.fillText(v,944+RX+33*Math.cos(a)-2.5,224+33*Math.sin(a)+3)}
  [['33',-40],['45',0],['78',40]].forEach(([t,d])=>{const a=(d-90)*deg;x.fillText(t,64+40*Math.cos(a)-5,620+40*Math.sin(a)+3)});
  [['33',694],['45',710],['78',726]].forEach(([t,y])=>x.fillText(t,119,y+2.5));[['8',322],['16',335]].forEach(([t,y])=>x.fillText(t,966+RX,y+2.5));
  if(logo.complete&&logo.naturalWidth){const t=document.createElement('canvas');t.width=1824;t.height=336;const tx=t.getContext('2d');tx.drawImage(logo,0,0,1824,336);tx.globalCompositeOperation='source-in';tx.fillStyle=INK.logo;tx.fillRect(0,0,1824,336);x.globalAlpha=Math.min(1,INK.a+.05);x.drawImage(t,560,724-14,170,31)}
  x.restore();
}
logo.onload=()=>decal.userData.draw();document.fonts?.ready.then(()=>decal.userData.draw());decal.userData.draw();
const decalPlane=mesh(new THREE.PlaneGeometry(10,7.74),new THREE.MeshStandardMaterial({map:decal,transparent:true,roughness:.7,depthWrite:false}));
decalPlane.rotation.x=-Math.PI/2;decalPlane.position.set(0,.002,.0);decalPlane.renderOrder=1;deck.add(decalPlane);
/* the sharp patches sit in the same plane, mapped the same way as the big decal (svg u,v -> u/100-5, v/100-3.87) */
PATCHES.forEach(p=>{p.tex.anisotropy=16;const m=mesh(new THREE.PlaneGeometry((p.u1-p.u0)/100,(p.v1-p.v0)/100),new THREE.MeshStandardMaterial({map:p.tex,transparent:true,roughness:.7,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set((p.u0+p.u1)/200-5,.0028,(p.v0+p.v1)/200-3.87);m.renderOrder=1;deck.add(m)}); /* p183: a hair above the big decal, not in its plane: Cycles skipped the decal under a patch's clear pixels, so the Top plate lost the top of the volume scale */
/* p122: shadow catcher just above the plinth top. The plinth is near-black, so the key light's own shadow barely changes it;
   this layer darkens only where something blocks the key, giving the controls a real, directional cast shadow */
const shCatch=new THREE.Mesh(new THREE.PlaneGeometry(9.15,7.35),new THREE.ShadowMaterial({opacity:.5,depthWrite:false}));shCatch.rotation.x=-Math.PI/2;shCatch.position.set(-.2,.0026,0);shCatch.receiveShadow=true;shCatch.renderOrder=2;deck.add(shCatch);

/* baked occlusion: where a part meets the plinth the light is blocked from every side, so the surface darkens
   in a soft pool around its foot. Real-time AO would cost a second pass every frame; these never change. */
const aoTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(0,0,0,.8)');g.addColorStop(.45,'rgba(0,0,0,.42)');g.addColorStop(.72,'rgba(0,0,0,.1)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const aoMat=new THREE.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,color:0});
function aoPool(p,r,op=1){const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2),op===1?aoMat:aoMat.clone());if(op!==1)m.material.opacity=op;m.rotation.x=-Math.PI/2;m.position.set(p.x,.003,p.z);m.renderOrder=2;deck.add(m);return m}
/* p180: baked occlusion, rendered in Blender (Cycles AO, 256 samples) from the deck's own fixed geometry and stored inverted, so it
   drives the alpha of a black layer. One over the plinth top (every fixed part's contact darkening, masked to the plinth outline),
   one on the floor (the plinth and the four feet). They replace the blurred pools under fixed parts and the drawn contact shadow */
const aoL=new THREE.TextureLoader();
const bakedAO=(url,w,h,parent,pos,op)=>{const t=aoL.load(url,()=>{dirty=true});t.anisotropy=MAXANI;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:0,alphaMap:t,transparent:true,opacity:op,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(...pos);m.renderOrder=2;parent.add(m);return m};
const aoTop=bakedAO('assets/bake/ao_top.webp',10,7.74,deck,[0,.0024,0],.9);
const aoFloor=bakedAO('assets/bake/ao_floor.webp',16,14,scene,[.2,FLOOR+.004,0],.85);aoFloor.renderOrder=-1;
contact.visible=false;

/* ---------- platter: die-cast aluminium with strobe dots on the rim ---------- */
const PC=W(400,400);
const platter=new THREE.Group();platter.position.copy(PC);platter.scale.set(PS,1,PS);deck.add(platter);
const prof=[[0,.02],[3.50,.02],[3.555,.06],[3.555,.08],[3.352,.283],[3.34,.30],[3.33,.30],[0,.30]].map(([r,y])=>new THREE.Vector2(r,y));
const platBody=mesh(new THREE.LatheGeometry(prof,512),M.alu);platter.add(platBody);
const dots=canvasTex(4096,64,(x,w,h)=>{x.fillStyle='#d9d6cf';x.fillRect(0,0,w,h);x.fillStyle='#24221e';
  [[8,150],[26,156],[44,162]].forEach(([y,n])=>{for(let i=0;i<n;i++){const px=(i+.5)*w/n;x.fillRect(px-4,y,8,8)}});});
{const x=dots.userData.canvas.getContext('2d'),h=dots.userData.canvas.height,g=x.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.55,'rgba(0,0,0,.12)');g.addColorStop(1,'rgba(0,0,0,.62)');x.fillStyle=g;x.fillRect(0,0,dots.userData.canvas.width,h);dots.needsUpdate=true}
/* p123 strobe: the lamp's red light on the band, in world space (the band turns, the light doesn't). Metal shows light only as
   reflection, so a real light source gave a hot spot; this tints the bright band where the lamp reaches, the dot holes stay dark */
const strobeU={value:0},lampW={value:new THREE.Vector3(99,0,99)};
/* p160: the top view looks straight down the band, so the tint read as a copper wash there; it's softer and tighter in top only */
const strobeG={value:7},strobeR={value:.45};
function strobeLit(m,k=1){m.onBeforeCompile=sh=>{sh.uniforms.uStrobe=strobeU;sh.uniforms.uLamp=lampW;sh.uniforms.uSG=strobeG;sh.uniforms.uSR=strobeR;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSW;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvSW=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSW;uniform float uStrobe,uSG,uSR;uniform vec3 uLamp;').replace('#include <opaque_fragment>','#include <opaque_fragment>\n{float d=distance(vSW.xz,uLamp.xz);float f=exp(-d*d/uSR)*uStrobe*uSG;float lum=dot(diffuseColor.rgb,vec3(.3333));gl_FragColor.rgb+=vec3(1.,.07,.015)*f*smoothstep(.12,.55,lum)*'+k.toFixed(2)+';}')};m.customProgramCacheKey=()=>'strobe'+k;return m}
const rim=mesh(new THREE.CylinderGeometry(3.368,3.568,.2,256,1,true),strobeLit(new THREE.MeshPhysicalMaterial({map:dots,metalness:1,roughness:.45,anisotropy:.6,bumpMap:dots,bumpScale:1.2,envMapIntensity:.5})));rim.position.y=.18;platter.add(rim);
/* the angled chamfer on the platter's top edge: a narrow flat polished cone at 45 degrees from the mat to the top of
   the strobe band, which continues the same slope; a single profile segment keeps its normals exact, so it reads as one crisp facet catching the softbox */
const chamferGeo=new THREE.LatheGeometry([[3.315,.335],[3.373,.277]].map(([r,y])=>new THREE.Vector2(r,y)),512);
const lip=mesh(chamferGeo,strobeLit(new THREE.MeshPhysicalMaterial({color:0xe2dfd8,metalness:1,roughness:.32,anisotropy:.5,envMapIntensity:1.15}),.6));platter.add(lip);
/* p188: the platter body, band, chamfer and spindle look the same at every angle, so they are in the Cycles plate (the band
   without its dots: plateMat). Over the plate only the dots turn, on a thin layer of their own, and the strobe's red tint
   is drawn live there whenever the lamp's Cycles frame isn't showing */
platBody.userData.plateFixed=lip.userData.plateFixed=rim.userData.plateFixed=true;
rim.userData.plateMat=new THREE.MeshPhysicalMaterial({color:0xd9d6cf,metalness:1,roughness:.45,anisotropy:.6,envMapIntensity:.5});
const dotsOnly=canvasTex(4096,64,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#24221e';[[8,150],[26,156],[44,162]].forEach(([y,n])=>{for(let i=0;i<n;i++){const px=(i+.5)*w/n;x.fillRect(px-4,y,8,8)}})});
const rimDots=mesh(new THREE.CylinderGeometry(3.3695,3.5695,.2,256,1,true),new THREE.MeshStandardMaterial({map:dotsOnly,transparent:true,alphaTest:.5,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
rimDots.position.y=.18;rimDots.userData.plateOnly=true;rimDots.visible=false;platter.add(rimDots);
const rimTint=mesh(rim.geometry,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  uniforms:{map:{value:dots},uStrobe:strobeU,uLamp:lampW,uSG:strobeG,uSR:strobeR},
  vertexShader:'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'uniform sampler2D map;uniform float uStrobe,uSG,uSR;uniform vec3 uLamp;varying vec2 vU;varying vec3 vW;void main(){float d=distance(vW.xz,uLamp.xz);float f=exp(-d*d/uSR)*uStrobe*uSG*.35;float lum=dot(texture2D(map,vU).rgb,vec3(.3333));gl_FragColor=vec4(vec3(1.,.07,.015)*f*smoothstep(.12,.55,lum),1.);}'}));
rimTint.position.y=.18;rimTint.userData.plateOnly=rimTint.userData.manual=true;rimTint.visible=false;platter.add(rimTint);
const matGrain=canvasTex(1024,1024,(x,w,h)=>{const d=x.createImageData(w,h);for(let i=0;i<w*h;i++){const v=118+Math.random()*30;d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v;d.data[i*4+3]=255}x.putImageData(d,0,0)},{srgb:false,repeat:[3,3]});
const matTop=canvasTex(2048,2048,()=>{});matTop.userData.draw=()=>{const x=matTop.userData.canvas.getContext('2d');x.fillStyle='#111111';x.fillRect(0,0,2048,2048);
  if(logo.complete&&logo.naturalWidth){const t=document.createElement('canvas');t.width=1824;t.height=336;const tx=t.getContext('2d');tx.drawImage(logo,0,0,1824,336);tx.globalCompositeOperation='source-in';tx.fillStyle='#8f8b84';tx.fillRect(0,0,1824,336);
    x.globalAlpha=.85;x.drawImage(t,1024-700,1024-56,620,114)}matTop.needsUpdate=true;dirty=true};
matTop.userData.draw();logo.addEventListener('load',()=>matTop.userData.draw());
M.mat=new THREE.MeshPhysicalMaterial({color:0xffffff,map:matTop,roughness:.9,roughnessMap:matGrain,normalMap:scanTex('assets/tex/rubber_n.webp',5),normalScale:new THREE.Vector2(.7,.7),sheen:.35,sheenRoughness:.7,sheenColor:0x2c2c2c});
const mat=mesh(new THREE.CylinderGeometry(3.32,3.32,.02,512),[M.rubber,M.mat,M.rubber]);mat.position.y=.31;platter.add(mat);
const spindle=mesh(new THREE.CylinderGeometry(.035,.04,.2,24),M.chrome);spindle.position.y=.42;platter.add(spindle);
const spinCap=mesh(new THREE.SphereGeometry(.036,16,8,0,Math.PI*2,0,Math.PI/2),M.chrome);spinCap.position.y=.52;platter.add(spinCap);
spindle.userData.plateFixed=spinCap.userData.plateFixed=true;
/* p113: the platter's shadow on the plinth fades out softly, darkest right at its foot, offset a touch away from the key light */
const platShTex=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),g=x.createRadialGradient(256,256,0,256,256,256),f=r=>r/4.1;
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(f(3.26),'rgba(0,0,0,0)');g.addColorStop(f(3.34),'rgba(0,0,0,.62)');g.addColorStop(f(3.48),'rgba(0,0,0,.3)');g.addColorStop(f(3.73),'rgba(0,0,0,.08)');g.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g;x.fillRect(0,0,512,512);return new THREE.CanvasTexture(c)})();
const platShadow=mesh(new THREE.PlaneGeometry(8.2,8.2),new THREE.MeshBasicMaterial({map:platShTex,transparent:true,depthWrite:false,color:0}));platShadow.rotation.x=-Math.PI/2;platShadow.scale.set(PS,PS,1);platShadow.renderOrder=2;platShadow.position.set(PC.x+.05,.004,PC.z-.04);deck.add(platShadow);

/* ---------- the record: grooves, track gaps, label, circular anisotropic sheen ---------- */
const recGroup=new THREE.Group();recGroup.position.copy(PC);recGroup.position.y=.333;recGroup.scale.set(PS,1,PS);deck.add(recGroup);
const recSpin=new THREE.Group();recGroup.add(recSpin);
const RS=1024;
const faceA=canvasTex(RS*2,RS*2,()=>{}),faceB=canvasTex(RS*2,RS*2,()=>{}),recOver=canvasTex(RS*2,RS*2,()=>{});
const roughA=canvasTex(1024,1024,()=>{},{srgb:false}),roughB=canvasTex(1024,1024,()=>{},{srgb:false});faceA.userData.rough=roughA;faceB.userData.rough=roughB;
const aniso=canvasTex(512,512,(x,w,h)=>{const d=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const dx=i-w/2+.5,dy=j-h/2+.5,l=Math.hypot(dx,dy)||1,k=(j*w+i)*4;
  d.data[k]=(-dy/l*.5+.5)*255;d.data[k+1]=(dx/l*.5+.5)*255;d.data[k+2]=l>w*.16&&l<w*.49?255:30;d.data[k+3]=255}x.putImageData(d,0,0)},{srgb:false});
/* groove relief: a normal map of fine concentric ridges across the playing area (flat over the label) */
const grooveN=canvasTex(1024,1024,(x,w,h)=>{const d=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const dx=i-w/2+.5,dy=j-h/2+.5,l=Math.hypot(dx,dy)||1,k=(j*w+i)*4;
  let nx=0,ny=0;if(l>w*.165&&l<w*.497){const sl=Math.sin(l*2.1)*.45;nx=dx/l*sl;ny=dy/l*sl}const nz=1/Math.hypot(nx,ny,1);
  d.data[k]=(nx*nz*.5+.5)*255;d.data[k+1]=(ny*nz*.5+.5)*255;d.data[k+2]=(nz*.5+.5)*255;d.data[k+3]=255}x.putImageData(d,0,0)},{srgb:false});
const vinyl=t=>new THREE.MeshPhysicalMaterial({map:t,roughnessMap:t.userData.rough,roughness:1,metalness:0,clearcoat:.06,clearcoatRoughness:.5,specularIntensity:.6,normalMap:grooveN,normalScale:new THREE.Vector2(.16,.16),anisotropy:.35,anisotropyMap:aniso,envMapIntensity:.3});
const recMats=[new THREE.MeshPhysicalMaterial({color:0x0b0b0c,roughness:.4,clearcoat:.3,envMapIntensity:.8}),vinyl(faceA),vinyl(faceB)];
const record=mesh(new THREE.CylinderGeometry(3.31,3.31,.022,512),recMats);recSpin.add(record);
/* a rounded lip around the rim, like real vinyl: hides the knife edge of the disc so the bevel reads smooth, not stair-stepped */
const recLip=mesh(new THREE.TorusGeometry(3.302,.0115,24,512),new THREE.MeshPhysicalMaterial({color:0x0d0d0e,roughness:.34,clearcoat:.5,clearcoatRoughness:.22,envMapIntensity:.9}));
recLip.rotation.x=Math.PI/2;recSpin.add(recLip);
const recBase=canvasTex(RS*2,RS*2,()=>{}),recBaseR=canvasTex(1024,1024,()=>{},{srgb:false});recBase.userData.rough=recBaseR;
record.userData.plateMat=[recMats[0],vinyl(recBase),recMats[2]];
const hidM=new THREE.MeshBasicMaterial({visible:false});
const recTop=mesh(new THREE.CylinderGeometry(3.31,3.31,.0001,512),[hidM,new THREE.MeshPhysicalMaterial({map:recOver,transparent:true,roughness:.55,metalness:0,clearcoat:.06,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),hidM]);
recTop.position.y=.0112;recTop.visible=false;recTop.userData.plateOnly=true;recSpin.add(recTop);
const recCatch=mesh(new THREE.PlaneGeometry(6.62,6.62),new THREE.ShadowMaterial({opacity:.5,depthWrite:false}));recCatch.rotation.x=-Math.PI/2;recCatch.position.y=.0114;recCatch.receiveShadow=true;recCatch.renderOrder=2;recCatch.visible=false;recCatch.userData.plateOnly=true;recGroup.add(recCatch);
const playedMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{c:{value:new THREE.Color('#c4702a')},a:{value:.028},r0:{value:1},r1:{value:1}},
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 c;uniform float a,r0,r1;varying vec2 vU;void main(){float r=length(vU-.5)*2.;float m=smoothstep(r0-.003,r0+.002,r)*(1.-smoothstep(r1-.002,r1+.002,r));float ln=1.-smoothstep(.0012,.0042,abs(r-r0));float al=a*m+ln*.42;if(al<=.001)discard;gl_FragColor=vec4(c,al);'+'\n#include <colorspace_fragment>\n}'});
const played=new THREE.Mesh(new THREE.PlaneGeometry(6.62,6.62),playedMat);played.rotation.x=-Math.PI/2;played.position.y=.0118;played.renderOrder=2;played.visible=false;recGroup.add(played);
let playedAccent='';
let cover=null,coverSrc='',coverA=1,coverFade=0;
/* the cover fades onto the label (450ms, strong ease-out) instead of popping in when the image arrives */
function loadCover(){const src=album?.cover||'';if(src===coverSrc)return;coverSrc=src;cover=null;cancelAnimationFrame(coverFade);if(!src)return drawFaces();
  const im=new Image();im.crossOrigin='anonymous';im.decoding='async';
  im.onload=()=>{if(coverSrc!==src)return;cover=im;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){coverA=1;return drawFaces()}
    coverA=0;drawFaces();const t0=performance.now(),D=450;
    const step=now=>{const t=Math.min(1,(now-t0)/D);coverA=1-Math.pow(1-t,3);relabel();if(t<1)coverFade=requestAnimationFrame(step)};
    coverFade=requestAnimationFrame(step)};
  im.onerror=()=>drawFaces();im.src=src}
/* p188 modes: 'base' is the bare vinyl Cycles renders (the same for every album: no gaps, dust or label); 'over' is everything
   else on a clear sheet, drawn live over that frame and turning with the record */
function drawFace(tex,sideIdx,mode){
  if(tex===faceA&&!mode)drawFace(recOver,sideIdx,'over');
  const c=tex.userData.canvas,x=c.getContext('2d'),R=RS,k=R/331,over=mode==='over',base=mode==='base';
  x.clearRect(0,0,c.width,c.height);x.save();x.translate(R,R);
  if(!over){x.fillStyle='#0b0b0c';x.beginPath();x.arc(0,0,R,0,7);x.fill();
  // grooves: hundreds of fine rings with slightly varying sheen
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let r=(R_IN-6)*k;r<=329*k;r+=1.6){x.strokeStyle=`rgba(255,255,255,${(.02+rnd()*.035).toFixed(3)})`;x.lineWidth=.8;x.beginPath();x.arc(0,0,r,0,7);x.stroke()}
  x.strokeStyle='rgba(255,255,255,.05)';x.lineWidth=2;x.beginPath();x.arc(0,0,329.6*k,0,7);x.stroke();
  x.strokeStyle='rgba(255,255,255,.1)';x.lineWidth=7;x.beginPath();x.arc(0,0,(R_IN-10)*k,0,7);x.stroke()}
  // silent gaps between tracks on this side
  const sd=sides?.[sideIdx];
  const gapR=[];
  if(sd&&tracks?.length&&!base)for(let t=sd.from+1;t<=sd.to;t++){const f=(tracks[t].start-sd.start)/sd.dur,r=rAt(f)*k;gapR.push(r);
    x.strokeStyle='rgba(3,3,3,.85)';x.lineWidth=3.2*k;x.beginPath();x.arc(0,0,r,0,7);x.stroke();
    x.strokeStyle='rgba(255,255,255,.085)';x.lineWidth=.6*k;x.beginPath();x.arc(0,0,r+2.2*k,0,7);x.stroke();
    x.strokeStyle='rgba(255,255,255,.05)';x.lineWidth=.6*k;x.beginPath();x.arc(0,0,r-2.2*k,0,7);x.stroke()}
  /* a lived-in record: a few dust specks and faint hairline scratches, seeded per album so they stay put */
  if(!base){let q=[...(album?.id||'x')].reduce((a,c)=>a*31+c.charCodeAt(0)|0,9+sideIdx)>>>0||7;const rn=()=>(q=(q*16807)%2147483647)/2147483647;
    for(let i=0;i<70;i++){const a=rn()*7,r=(R_IN+rn()*(R_OUT-R_IN))*k;x.fillStyle='rgba(235,228,214,'+(.12+rn()*.3).toFixed(2)+')';x.beginPath();x.arc(Math.cos(a)*r,Math.sin(a)*r,.6+rn()*1.3,0,7);x.fill()}
    x.lineWidth=.7;for(let i=0;i<9;i++){const a=rn()*7,r=(R_IN+20+rn()*(R_OUT-R_IN-30))*k,l=.2+rn()*.5;x.strokeStyle='rgba(255,255,255,'+(.05+rn()*.06).toFixed(3)+')';x.beginPath();x.arc(0,0,r,a,a+l);x.stroke()}}
  /* roughness: grooves satin, the land between tracks and the lead-in/out glossy */
  {const rc=!over&&tex.userData.rough?.userData.canvas;if(rc){const y=rc.getContext('2d'),s2=rc.width/2,kk=s2/331;y.setTransform(1,0,0,1,s2,s2);
    y.fillStyle='rgb(150,150,150)';y.fillRect(-s2,-s2,rc.width,rc.height);
    y.fillStyle='rgb(150,150,150)';y.beginPath();y.arc(0,0,331*kk,0,7);y.arc(0,0,(R_OUT+3)*kk,0,7,true);y.fill();
    {const g=y.createRadialGradient(0,0,104*kk,0,0,(R_IN+4)*kk);g.addColorStop(0,'rgb(122,122,122)');g.addColorStop(.85,'rgb(126,126,126)');g.addColorStop(1,'rgb(150,150,150)');
     y.fillStyle=g;y.beginPath();y.arc(0,0,(R_IN+4)*kk,0,7);y.arc(0,0,104*kk,0,7,true);y.fill()}
    y.strokeStyle='rgb(128,128,128)';y.lineWidth=3.6*kk;gapR.forEach(r=>{y.beginPath();y.arc(0,0,r/k*kk,0,7);y.stroke()});
    y.fillStyle='rgb(200,200,200)';y.beginPath();y.arc(0,0,104*kk,0,7);y.fill();y.setTransform(1,0,0,1,0,0);tex.userData.rough.needsUpdate=true}}
  // label: cover, ring, rim text, spindle hole
  if(!base)drawLabel(x,k,sideIdx);
  x.restore();tex.needsUpdate=true;dirty=true;
}
function drawLabel(x,k,sideIdx){
  const lr=104*k;x.save();x.beginPath();x.arc(0,0,lr,0,7);x.clip();
  x.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--accent')||'#c4702a';x.fillRect(-lr,-lr,lr*2,lr*2);
  if(cover&&coverA>0){x.globalAlpha=.96*coverA;x.drawImage(cover,-lr,-lr,lr*2,lr*2);x.globalAlpha=1}
  x.fillStyle='rgba(0,0,0,.5)';x.beginPath();x.arc(0,0,lr,0,Math.PI*2);x.moveTo(70*k,0);x.arc(0,0,70*k,0,Math.PI*2,true);x.fill();
  /* paper label: a fine fibre grain over the print */
  {let q=11;const rn=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<1400;i++){const a=rn()*7,r=Math.sqrt(rn())*lr;x.fillStyle=rn()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.07)';x.fillRect(Math.cos(a)*r,Math.sin(a)*r,1+rn()*2.2,.8)}}
  x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=2;x.beginPath();x.arc(0,0,lr,0,7);x.stroke();
  const txt=((sides?.length>1)?'SIDE '+'AB'[sideIdx]:'LONG PLAYER')+'  ·  33⅓ RPM  ·  '+(album?.name||'').toUpperCase();
  x.fillStyle='#f4ebd7';x.font=`500 ${Math.round(11*k)}px "Space Grotesk",Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';
  const rr=86*k,chars=[...txt],sp=Math.min(.085,5.6/chars.length);chars.forEach((ch,i)=>{const a=-Math.PI/2+(i-(chars.length-1)/2)*sp;x.save();x.rotate(a+Math.PI/2);x.fillText(ch,0,-rr);x.restore()});
  x.fillStyle='#d9d3c6';x.beginPath();x.arc(0,0,5*k,0,7);x.fill();x.fillStyle='#111';x.beginPath();x.arc(0,0,3.4*k,0,7);x.fill();
  x.restore();
}
let faceSides=[0,1];
/* repaint just the label on both faces (used while the cover fades in) */
function relabel(){[[faceA,faceSides[0]],[faceB,faceSides[1]],[recOver,faceSides[0]]].forEach(([tex,sd])=>{const x=tex.userData.canvas.getContext('2d');x.save();x.translate(RS,RS);drawLabel(x,RS/331,sd);x.restore();tex.needsUpdate=true});dirty=true}
function drawFaces(other){const sd=side||0;faceSides=[sd,other??(sd?0:1)];drawFace(faceA,faceSides[0]);drawFace(faceB,faceSides[1])}
drawFaces();drawFace(recBase,0,'base');

/* ---------- tonearm: base, gimbal, S-tube, counterweight, headshell, cartridge, stylus ---------- */
const PV=W(P.x,P.y);
const base=new THREE.Group();base.position.copy(PV);deck.add(base);
base.add(mesh(bevCyl(.6,.62,.1,96),M.satin).translateY(.05));
const knurl=canvasTex(1024,32,(x,w,h)=>{x.fillStyle='#3a3936';x.fillRect(0,0,w,h);x.fillStyle='#111';for(let i=0;i<w;i+=8)x.fillRect(i,0,4,h)},{srgb:true});
base.add(mesh(knurlGeo(.56,.14,120,.011),[M.satin,new THREE.MeshPhysicalMaterial({color:0x2c2b29,metalness:.85,roughness:.38,anisotropy:.4})]).translateY(.17));
base.add(mesh(bevCyl(.34,.36,.24,64),M.chrome).translateY(.36));
base.add(mesh(bevCyl(.22,.22,.12,48),M.black).translateY(.53));
const armYaw=new THREE.Group();armYaw.position.set(PV.x,.569,PV.z);deck.add(armYaw);
const armPitch=new THREE.Group();armYaw.add(armPitch);
/* p156: the gimbal as a real bearing. A flat turned ring round the pivot, two slotted pivot screws across it, and a bearing block
   the tube passes through, with a turned collar either side */
const gimbal=mesh(new THREE.TorusGeometry(.2,.034,20,72),M.chrome);gimbal.rotation.x=Math.PI/2;gimbal.scale.z=.68;gimbal.position.y=.03;gimbal.name='decor';armPitch.add(gimbal);
[-1,1].forEach(s=>{const sc=mesh(bevCyl(.042,.042,.07,32,.008),M.screw);sc.rotation.x=Math.PI/2;sc.position.set(0,.03,s*.235);sc.name='decor';armPitch.add(sc);
  const sl=mesh(new THREE.BoxGeometry(.066,.011,.012),M.well);sl.position.set(0,.03,s*.27);sl.name='decor';armPitch.add(sl)});
{const b=mesh(new RoundedBoxGeometry(.2,.12,.15,3,.03),M.hsPlate);b.position.y=.055;b.name='decor';armPitch.add(b)}
[-1,1].forEach(s=>{const c=mesh(bevCyl(.052,.052,.05,32,.01),M.chrome);c.rotation.z=Math.PI/2;c.position.set(s*.125,.055,0);c.name='decor';armPitch.add(c)});
// the S-shaped tube, sampled from the same path the SVG deck draws
function bez(p0,p1,p2,p3,t){const u=1-t;return u*u*u*p0+3*u*u*t*p1+3*u*t*t*p2+t*t*t*p3}
const pts=[];
for(let i=0;i<=12;i++){const x=-46+106*i/12;pts.push([x,0])}
/* p124: the S ends at the back of the angled headshell (ARM_OFF toward the spindle), same path as the 2D arm */
const aO=(typeof ARM_OFF==="number"?ARM_OFF:26)*deg,aL=typeof L==='number'?L:463,tE=[aL-26*Math.cos(aO),-26*Math.sin(aO)],tC=[tE[0]-40*Math.cos(aO),tE[1]-40*Math.sin(aO)];
for(let i=1;i<=24;i++){const t=i/24;pts.push([bez(60,150,170,255,t),bez(0,0,-30,-30,t)])}
for(let i=1;i<=24;i++){const t=i/24;pts.push([bez(255,325,tC[0],tE[0],t),bez(-30,-30,tC[1],tE[1],t)])}
const tubeCurve=new THREE.CatmullRomCurve3(pts.map(([x,z])=>new THREE.Vector3(x/100,.06*(1-(x+46)/(tE[0]+46)),z/100)));
const tube=mesh(new THREE.TubeGeometry(tubeCurve,240,.036,20),M.chrome);armPitch.add(tube);
// counterweight with a printed scale collar that turns with the dial
const cwGroup=new THREE.Group();cwGroup.position.set(-.92,.06,0);armPitch.add(cwGroup);
/* p156: a turned counterweight: satin body with two cut rings, a knurled grip at the front and a polished cap on the back */
const cwBody=mesh(bevCyl(.21,.21,.5,64,.03),M.hsPlate);cwBody.rotation.z=Math.PI/2;cwBody.position.x=-.08;cwGroup.add(cwBody);
[-.2,-.26].forEach(x=>{const g=mesh(new THREE.TorusGeometry(.209,.005,8,64),M.well);g.rotation.y=Math.PI/2;g.position.x=x;cwGroup.add(g)});
{const kn=canvasTex(1024,32,(x,w,h)=>{x.fillStyle='#55524d';x.fillRect(0,0,w,h);x.fillStyle='#141312';for(let i=0;i<w;i+=6)x.fillRect(i,0,3,h)});
 const grip=mesh(knurlGeo(.218,.09,56,.01,.006),[M.hsPlate,new THREE.MeshPhysicalMaterial({color:0x3a3835,metalness:.85,roughness:.36})]);grip.rotation.z=Math.PI/2;grip.position.x=.11;cwGroup.add(grip)}
{const cap=mesh(bevCyl(.15,.17,.035,64,.012),M.chrome);cap.rotation.z=Math.PI/2;cap.position.x=-.345;cwGroup.add(cap)}
const scaleTex=canvasTex(512,128,(x,w,h)=>{x.fillStyle='#dedad1';x.fillRect(0,0,w,h);x.fillStyle='#1d1c1a';x.font='bold 30px "Space Grotesk",Arial,sans-serif';x.textAlign='center';
  for(let i=0;i<40;i++){const px=i*w/40;x.fillRect(px,i%5?80:60,2,h);if(i%10===0)x.fillText(String((i/10)|0),px+2,44)}});
/* p179: a solid turned collar (it was an open sleeve you could see into), a hair under the body so it reads as its own part */
const cwRing=mesh(new THREE.CylinderGeometry(.205,.205,.14,64,1,false),[new THREE.MeshPhysicalMaterial({map:scaleTex,roughness:.5,metalness:.05}),M.foot,M.foot]);cwRing.rotation.z=Math.PI/2;cwRing.position.x=.24;cwGroup.add(cwRing);
cwRing.userData.liveAlways=true;   /* p188: its printed scale turns with the tracking force, so it stays live over the arm's Cycles frame */
const cwIdx=mesh(new THREE.BoxGeometry(.04,.02,.02),M.red);cwIdx.position.set(.32,.0,.22);armPitch.add(cwIdx);cwIdx.position.set(-.6,.06,.225);
const stub=mesh(new THREE.CylinderGeometry(.06,.06,.4,24),M.chrome);stub.rotation.z=Math.PI/2;stub.position.set(-.5,.06,0);armPitch.add(stub);
tag(cwGroup,'cw');
// headshell + cartridge + stylus
const hsP=new THREE.Group();hsP.position.set(aL/100,0,0);hsP.rotation.y=-aO;armPitch.add(hsP);
const hs=new THREE.Group();hs.position.set(-.04,0,0);hsP.add(hs);
/* p156: the headshell as a machined plate, narrow at the back and wide at the front, two mounting slots with screws in them,
   a bayonet collar with a knurled locking ring at the back. Under it a cartridge with a raked front and a printed model line,
   and a red stylus carrier with its cantilever and diamond */
const ext=(pts,depth,bev=.006,holes=[])=>{const s=new THREE.Shape(pts.map(([a,b])=>new THREE.Vector2(a,b)));holes.forEach(h=>s.holes.push(new THREE.Path(h.map(([a,b])=>new THREE.Vector2(a,b)))));
  const g=new THREE.ExtrudeGeometry(s,{depth:depth-bev*2,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:12});g.center();return g};
const slotPath=(x0,x1,z,w)=>{const p=[];for(let i=0;i<=8;i++){const a=Math.PI/2+i/8*Math.PI;p.push([x0+w/2*Math.cos(a),z+w/2*Math.sin(a)])}for(let i=0;i<=8;i++){const a=-Math.PI/2+i/8*Math.PI;p.push([x1+w/2*Math.cos(a),z+w/2*Math.sin(a)])}return p};
{const plate=mesh(ext([[-.29,-.1],[.2,-.15],[.28,-.13],[.3,-.08],[.3,.08],[.28,.13],[.2,.15],[-.29,.1]],.036,.007,[slotPath(-.04,.1,-.075,.026),slotPath(-.04,.1,.075,.026)]),M.hsPlate);
 plate.rotation.x=-Math.PI/2;hs.add(plate);
 [-.075,.075].forEach(z=>{const s=mesh(bevCyl(.019,.019,.018,20,.004),M.screw);s.position.set(.03,.026,z);s.name='decor';hs.add(s)});
 const col=mesh(bevCyl(.06,.06,.11,40,.012),M.chrome);col.rotation.z=Math.PI/2;col.position.set(-.33,0,0);col.name='decor';hs.add(col);
 const kn=canvasTex(512,32,(x,w,h)=>{x.fillStyle='#5a5853';x.fillRect(0,0,w,h);x.fillStyle='#151413';for(let i=0;i<w;i+=6)x.fillRect(i,0,3,h)});
 const ring=mesh(new THREE.CylinderGeometry(.078,.078,.05,64,1,false),[new THREE.MeshPhysicalMaterial({map:kn,bumpMap:kn,bumpScale:1.2,metalness:.85,roughness:.38}),M.hsPlate,M.hsPlate]);ring.rotation.z=Math.PI/2;ring.position.set(-.41,0,0);ring.name='decor';hs.add(ring)}
const lift_=new THREE.CatmullRomCurve3([new THREE.Vector3(-.18,0,-.11),new THREE.Vector3(-.25,.03,-.22),new THREE.Vector3(-.3,.075,-.32)]);
hs.add(mesh(new THREE.TubeGeometry(lift_,24,.017,10),M.hsPlate));
{const pad=mesh(new RoundedBoxGeometry(.07,.016,.1,2,.007),M.hsPlate);pad.position.set(-.3,.08,-.34);pad.rotation.y=.5;hs.add(pad)}
const cart=mesh(ext([[-.15,0],[.12,0],[.155,-.04],[.13,-.12],[-.15,-.12]],.17,.008),new THREE.MeshPhysicalMaterial({color:0x0e0e0f,roughness:.3,clearcoat:.7,clearcoatRoughness:.15}));cart.position.set(0,-.086,0);hs.add(cart);
{const pr=mesh(new THREE.PlaneGeometry(.16,.04),new THREE.MeshStandardMaterial({map:inkTex('AT-VM95E',512,128,64,'rgba(222,216,204,.9)'),transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2}));pr.position.set(-.02,-.08,.0862);hs.add(pr)}
const guard=mesh(ext([[0,0],[.07,0],[.08,-.035],[.035,-.06],[0,-.06]],.11,.006),new THREE.MeshPhysicalMaterial({color:0x8c1d12,roughness:.32,clearcoat:.6,clearcoatRoughness:.2}));guard.position.set(.12,-.17,0);hs.add(guard);
const cant=mesh(new THREE.CylinderGeometry(.005,.008,.08,10),M.chrome);cant.position.set(.15,-.212,0);cant.rotation.z=.95;hs.add(cant);
const tip=mesh(new THREE.ConeGeometry(.008,.024,8),new THREE.MeshPhysicalMaterial({color:0xe8ecf0,roughness:.05,clearcoat:1,ior:2.4})/* p181: no transmission; on a part this small it bought nothing and made every frame render the whole deck twice */);tip.position.set(.175,-.228,0);tip.rotation.z=Math.PI;hs.add(tip);
tag(armPitch,'arm');tag(cwGroup,'cw');
shadowy(armPitch);
/* p158: needle state, shown where you're already looking, in the album's accent.
   Down: a small lit contact point where the stylus meets the groove, its halo breathing while the record turns.
   Up: the point opens into a dashed ring on the record under the stylus (where it will land), joined to the stylus by a hairline,
   so the gap reads as a gap. Only over the record; hidden when parked or mid-flip */
const mkMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,blending:THREE.AdditiveBlending,
  uniforms:{c:{value:new THREE.Color('#c4702a')},down:{value:0},pulse:{value:0}},
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 c;uniform float down,pulse;varying vec2 vU;void main(){vec2 q=(vU-.5)*2.;float r=length(q);
    float dot_=1.-smoothstep(.028,.05,r),halo=exp(-r*r*7.)*(.26+.12*pulse);
    float seg=step(.38,fract(atan(q.y,q.x)/6.2832*12.)),ring=(1.-smoothstep(.008,.036,abs(r-.235)))*seg;
    vec3 col=c*((dot_*1.7+halo)*down+ring*.95*(1.-down));if(max(col.r,max(col.g,col.b))<.002)discard;gl_FragColor=vec4(col,1.);}`});
const needleMk=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),mkMat);needleMk.rotation.x=-Math.PI/2;needleMk.renderOrder=3;needleMk.visible=false;scene.add(needleMk);
const needleLine=new THREE.Mesh(new THREE.CylinderGeometry(.0045,.0045,1,8),new THREE.MeshBasicMaterial({color:0xc4702a,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
needleLine.renderOrder=3;needleLine.visible=false;scene.add(needleLine);
const tipW=new THREE.Vector3(),rcW=new THREE.Vector3();
// arm rest with its clip
/* p124: under the tube, which runs .30 to the outside of the arm line at this point of the S */
const restP=new THREE.Vector3(PV.x+2.75*Math.cos(REST*deg)+.30*Math.sin(REST*deg),0,PV.z+2.75*Math.sin(REST*deg)-.30*Math.cos(REST*deg));
const rest=new THREE.Group();rest.position.copy(restP);deck.add(rest);
/* p156: the rest as turned and moulded parts: a flanged foot, a tapered post, a U-shaped cradle with a rubber pad the tube lies on,
   and the clip on a visible hinge pin */
rest.add(mesh(bevCyl(.13,.14,.035,40,.01),M.hsPlate).translateY(.018));
rest.add(mesh(bevCyl(.05,.07,.6,32,.012),M.hsPlate).translateY(.33));
const cradle=new THREE.Group();cradle.position.y=.64;cradle.rotation.y=-REST*deg;rest.add(cradle);
cradle.add(mesh(new RoundedBoxGeometry(.26,.04,.16,3,.015),M.hsPlate).translateY(-.03));
[-1,1].forEach(s=>{const w=mesh(new RoundedBoxGeometry(.26,.1,.03,3,.012),M.hsPlate);w.position.set(0,.02,s*.065);cradle.add(w)});
cradle.add(mesh(new RoundedBoxGeometry(.24,.02,.1,2,.008),M.rubber).translateY(-.004));
const clip=new THREE.Group();clip.position.set(0,.68,0);clip.rotation.y=-REST*deg;rest.add(clip);
{const pin=mesh(new THREE.CylinderGeometry(.014,.014,.1,16),M.screw);pin.rotation.z=Math.PI/2;pin.position.set(0,.04,-.08);clip.add(pin)}
const clipBar=mesh(new RoundedBoxGeometry(.05,.03,.2,2,.01),M.chrome);clipBar.position.set(0,.06,.1);clip.add(clipBar);
// cue lever (fluid-damped in the logic)
const cueP=W(868+RX,690);const cue=new THREE.Group();cue.position.copy(cueP);deck.add(cue);
/* p156: the cue housing with a softer, deeper rounding and a slot the lever rises from; the lever ends in a flat finger paddle */
cue.add(mesh(new RoundedBoxGeometry(.32,.16,.46,5,.07),M.hsPlate).translateY(.08));
cue.add(mesh(new RoundedBoxGeometry(.07,.012,.2,2,.005),M.well).translateY(.161));
const cueArm=new THREE.Group();cueArm.position.y=.16;cue.add(cueArm);
const cueStick=mesh(bevCyl(.026,.03,.34,20,.008),M.chrome);cueStick.position.y=.17;cueArm.add(cueStick);
const cueKnob=mesh(new RoundedBoxGeometry(.11,.035,.15,3,.014),M.hsPlate);cueKnob.position.y=.35;cueArm.add(cueKnob);
tag(cue,'cue');

/* ---------- controls ---------- */
function labelTex(t,w=256,h=128,fs=40,col='#2a2824'){return canvasTex(w,h,(x,W2,H)=>{x.fillStyle='#cfcbc2';x.fillRect(0,0,W2,H);x.fillStyle=col;x.font=`600 ${fs}px "Space Grotesk",Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,W2/2,H/2+2)})}
/* p156: keys up close. A satin bezel set into the plinth with a dark gap all round, and a satin-metal cap with a fine brushed grain
   and soft edges. The legend is printed straight onto the cap (ink only, no paper patch behind it), at 4x the old density */
const brushed=canvasTex(1024,1024,(x,w,h)=>{x.fillStyle='#7a7a7a';x.fillRect(0,0,w,h);
  for(let i=0;i<5200;i++){const a=.03+Math.random()*.09;x.fillStyle=Math.random()<.5?`rgba(255,255,255,${a})`:`rgba(0,0,0,${a})`;x.fillRect(0,Math.random()*h,w,.5+Math.random()*1.3)}},{srgb:false});
/* p178: the dark machined arm parts take a scanned linear brush (ambientCG Metal011, CC0). Tried on the key caps too: it read as blotchy, so they keep the drawn brush */
M.hsPlate.roughnessMap=scanTex('assets/tex/brush_r.webp',2.5);M.hsPlate.roughness=.62;
M.cap=new THREE.MeshPhysicalMaterial({color:0xd3cfc6,metalness:.85,roughness:.9,roughnessMap:brushed,bumpMap:brushed,bumpScale:.06,anisotropy:.45,clearcoat:.25,clearcoatRoughness:.28});
M.bezel=new THREE.MeshPhysicalMaterial({color:0x1b1a19,metalness:.05,roughness:.48,clearcoat:.25,clearcoatRoughness:.35});
M.capSide=new THREE.MeshPhysicalMaterial({color:0xd3cfc6,metalness:.9,roughness:.3,anisotropy:.3,clearcoat:.3,clearcoatRoughness:.2}); /* the cap's sides: polished, so the face reads as its own part */
/* p183: rounded-rectangle outline, centred */
function rrPath(P,w,d,r){const x=w/2,z=d/2;P.moveTo(-x+r,-z);P.lineTo(x-r,-z);P.absarc(x-r,-z+r,r,-Math.PI/2,0);P.lineTo(x,z-r);P.absarc(x-r,z-r,r,0,Math.PI/2);P.lineTo(-x+r,z);P.absarc(-x+r,z-r,r,Math.PI/2,Math.PI);P.lineTo(-x,-z+r);P.absarc(-x+r,-z+r,r,Math.PI,Math.PI*1.5);return P}
/* outline points with repeats removed: where an arc starts on the point a line just reached (and at the close) the bevel otherwise spikes */
function rrPts(w,d,r){const o=[];for(const q of rrPath(new THREE.Path(),w,d,r).getPoints(10))if(!o.length||o[o.length-1].distanceTo(q)>1e-6)o.push(q);if(o[0].distanceTo(o[o.length-1])<1e-6)o.pop();return o}
function slab(w,d,r,h,b,seg,hole){r=Math.max(r,b+.008);if(hole)hole[2]=Math.max(hole[2],b+.008);const s=new THREE.Shape(rrPts(w,d,r));if(hole)s.holes.push(new THREE.Path(rrPts(...hole)));
  const g=new THREE.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:seg,curveSegments:10});g.rotateX(-Math.PI/2);g.translate(0,b,0);smoothN(g);return g} /* spans y 0..h */
function key3(name,x,y,w,d,label,fs){
  const g=new THREE.Group();g.position.copy(W(x,y));deck.add(g);
  const m=Math.min(w,d);
  /* p185: after the product photos. A flat black frame, barely proud of the plinth with a crisp chamfer, round a dark well;
     the cap has small-radius corners, polished sides, and a separate top panel set a hair inside its edge, so a fine line
     of light runs round the face. The legend is printed on that panel */
  g.add(mesh(slab(w+.11,d+.11,m*.08+.04,.022,.006,3,[w+.026,d+.026,m*.05+.016]),M.bezel).translateY(-.004));
  g.add(mesh(new RoundedBoxGeometry(w+.03,.02,d+.03,2,.006),M.well).translateY(-.012));                    /* the well floor in the gap */
  const cap=new THREE.Group();g.add(cap);
  const body=mesh(slab(w,d,m*.06+.012,.112,.009,3),M.capSide);body.position.y=.02;cap.add(body);          /* .02 to .132 */
  const pi=Math.min(.03,m*.09),panel=mesh(slab(w-pi,d-pi,m*.045+.01,.012,.003,2),M.cap);panel.position.y=.129;cap.add(panel); /* top at .141 */
  if(label){const tw=1024,th=Math.round(1024*d/w);
    const top=mesh(new THREE.PlaneGeometry(w*.8,d*.8),new THREE.MeshStandardMaterial({map:inkTex(label,tw,th,fs*4*.86/.8),transparent:true,roughness:.6,metalness:0,polygonOffset:true,polygonOffsetFactor:-2}));
    top.rotation.x=-Math.PI/2;top.position.y=.1415;top.name='ink';cap.add(top)}
  tag(g,name);shadowy(g);g.traverse(m=>{if(m.name==='ink')m.castShadow=false});return {g,cap};
}
const keys={
  start:{...key3('start',64,710,.66,.62,'START/STOP',30),x:0,phase:'up'},
  tempo:{...key3('tempo',936+RX,328,.32,.2,'',30),x:0,phase:'up'},
};
/* p156: each LED is a small domed red lens in a dark metal ring, glassy enough to hold a highlight when it's off */
const ledMat=()=>new THREE.MeshPhysicalMaterial({color:0x3a0e08,emissive:0xff4a20,emissiveIntensity:0,roughness:.12,clearcoat:1,clearcoatRoughness:.05});
const ledRing=new THREE.MeshPhysicalMaterial({color:0x2b2927,metalness:.85,roughness:.32});
const led=(x,y)=>{const m=mesh(new THREE.SphereGeometry(.028,24,12,0,Math.PI*2,0,Math.PI/2),ledMat(),W(x,y));m.scale.y=.62;
  const r=mesh(new THREE.TorusGeometry(.031,.007,10,40),ledRing);r.rotation.x=Math.PI/2;r.position.copy(W(x,y));r.position.y=.005;deck.add(r);return m};
const leds={s33:led(112,694),s45:led(112,710),s78:led(112,726),t8:led(961+RX,322),t16:led(961+RX,335)};
Object.values(leds).forEach(l=>{l.position.y=.003;deck.add(l)});
// 45 adapter in its recess
const adP=W(70,70);const ad=new THREE.Group();ad.position.copy(adP);deck.add(ad);
ad.add(mesh(new THREE.CylinderGeometry(.33,.33,.02,48),M.well).translateY(.0));
const puck=mesh(bevCyl(.25,.26,.1,64),M.alu);puck.position.y=.05;ad.add(puck);
const puckHub=mesh(new THREE.CylinderGeometry(.07,.07,.12,24),M.black);puckHub.position.y=.06;ad.add(puckHub);
tag(ad,'adapter');shadowy(ad);
// speed selector knob behind start/stop
/* p121: turned top faces for the knobs */
const turned=canvasTex(1024,1024,(x,w,h)=>{x.fillStyle='#8a8781';x.fillRect(0,0,w,h);for(let r=4;r<w/2;r+=1.2){x.strokeStyle='rgba('+(Math.random()<.5?'255,255,255':'0,0,0')+','+(.04+Math.random()*.07).toFixed(3)+')';x.lineWidth=1;x.beginPath();x.arc(w/2,h/2,r,0,7);x.stroke()}},{srgb:false});
function knobTop(g,r,y,col){const m=new THREE.MeshPhysicalMaterial({color:col,metalness:.85,roughness:.38,roughnessMap:turned,bumpMap:turned,bumpScale:.4,anisotropy:.6,anisotropyRotation:0,clearcoat:.2,clearcoatRoughness:.3});
  const top=mesh(new THREE.CircleGeometry(r*.9,64),m);top.rotation.x=-Math.PI/2;top.position.y=y+.001;g.add(top);
  const ring=mesh(new THREE.TorusGeometry(r*.93,.012,12,96),new THREE.MeshPhysicalMaterial({color:0xd8d4cc,metalness:1,roughness:.22}));ring.rotation.x=Math.PI/2;ring.position.y=y-.004;g.add(ring);return top}
/* p185: knobs after the product photos. A thin flange at the foot, a fine knurled wall, a chamfered shoulder and a turned top
   dished a touch toward the middle; the index is an inlaid line running from the shoulder in, not a bar stuck on top.
   Spans y .01 (flange foot) to h+.03 (shoulder). Returns the parts so the finish can recolour them */
function knob2(g,r,h,n,wall,knurl,topCol,idxCol){
  const flange=mesh(bevCyl(r+.022,r+.03,.02,96,.006),wall);flange.position.y=.02;g.add(flange);
  const k=mesh(knurlGeo(r,h,n,.007,.005),[wall,knurl]);k.position.y=.03+h/2;g.add(k);
  const y=.03+h,tm=new THREE.MeshPhysicalMaterial({color:topCol,metalness:.85,roughness:.36,roughnessMap:turned,bumpMap:turned,bumpScale:.35,anisotropy:.6,clearcoat:.2,clearcoatRoughness:.3});
  /* the shoulder: a lathe ring from the knurl's edge up a 45° chamfer to the face (lathe UVs run along the profile) */
  const sm=new THREE.MeshPhysicalMaterial({color:topCol,metalness:.9,roughness:.26,anisotropy:.6,clearcoat:.2,clearcoatRoughness:.25});
  const prof=[[r-.004,-.002],[r-.005,.004],[r-.02,.017],[r-.024,.019],[r-.03,.019]].map(([a,b])=>new THREE.Vector2(a,b));
  const sh=mesh(new THREE.LatheGeometry(prof,96),sm);sh.position.y=y;g.add(sh);
  const top=mesh(new THREE.CircleGeometry(r-.029,96),tm);top.rotation.x=-Math.PI/2;top.position.y=y+.019;g.add(top);
  const im=new THREE.MeshStandardMaterial({color:idxCol,roughness:.55}),len=r*.6;
  const idx=mesh(new RoundedBoxGeometry(.018,.005,len,2,.0024),im);idx.position.set(0,y+.0195,-(r-.04-len/2));g.add(idx);
  return {flange,k,top,tm,sm,idx,im}}
const spP=W(64,620);const spG=new THREE.Group();spG.position.copy(spP);deck.add(spG);
spG.add(mesh(new THREE.CylinderGeometry(.3,.3,.02,48),M.well));spG.add(mesh(bevCyl(.262,.268,.022,64),M.bezel).translateY(.011)); /* p183: collar */
const spKnob=new THREE.Group();spG.add(spKnob);
const spParts=knob2(spKnob,.226,.118,72,M.satin,new THREE.MeshPhysicalMaterial({color:0x34322f,metalness:.85,roughness:.34,anisotropy:.3}),0x2a2826,0xf3f0e8);
tag(spG,'speed');shadowy(spG);
// strobe illuminator: a red lamp that lights the rim dots
const lampP=W(118,650);const lamp=new THREE.Group();lamp.position.copy(lampP);deck.add(lamp);
lamp.add(mesh(bevCyl(.17,.19,.08,32),M.satin).translateY(.04));
const lensGlow=canvasTex(128,128,(x,w,h)=>{const g=x.createRadialGradient(w*.5,h*.46,0,w/2,h/2,w/2);g.addColorStop(0,'#ffe2c8');g.addColorStop(.18,'#ff7a48');g.addColorStop(.5,'#d81e08');g.addColorStop(.85,'#5a0602');g.addColorStop(1,'#2a0201');x.fillStyle=g;x.fillRect(0,0,w,h)});
const lens=mesh(new THREE.SphereGeometry(.1,32,16,0,Math.PI*2,0,Math.PI/2),new THREE.MeshPhysicalMaterial({color:0x2a0604,emissive:0xffffff,emissiveMap:lensGlow,emissiveIntensity:0,roughness:.06,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.2}));lens.scale.y=.55;lens.position.y=.08;lamp.add(lens);
{const bz=mesh(new THREE.TorusGeometry(.105,.014,12,64),M.chrome);bz.rotation.x=Math.PI/2;bz.position.y=.082;lamp.add(bz)}
/* the strobe light sits right over the lens, so its pool on the plinth is centred on the lamp */
const spill=(()=>{const t=canvasTex(128,128,(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,40,12,.55)');g.addColorStop(.35,'rgba(255,30,8,.18)');g.addColorStop(1,'rgba(255,20,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h)});
  const m=mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));m.rotation.x=-Math.PI/2;m.position.set(lampP.x,.004,lampP.z);m.renderOrder=3;deck.add(m);return m})();
lamp.getWorldPosition(lampW.value);
// anti-skate dial
const asP=W(944+RX,224);const asG=new THREE.Group();asG.position.copy(asP);deck.add(asG);
asG.add(mesh(new THREE.CylinderGeometry(.29,.29,.02,48),M.well));asG.add(mesh(bevCyl(.252,.258,.022,64),M.bezel).translateY(.011)); /* p183: collar */
const asKnob=new THREE.Group();asG.add(asKnob);
const asParts=knob2(asKnob,.214,.098,96,M.alu,new THREE.MeshPhysicalMaterial({color:0xbdb9b0,metalness:.9,roughness:.36,anisotropy:.3}),0xcfcbc3,0x1a1918);
tag(asG,'as');shadowy(asG);
// slider (volume) with ridged cap
const slTop=W(948+RX,FY-FH),slBot=W(948+RX,FY);
const slot=mesh(new RoundedBoxGeometry(.2,.04,FH/100+.36,2,.015),M.well);slot.position.set(slTop.x,-.13,(slTop.z+slBot.z)/2);deck.add(slot); /* p183: the channel floor, down inside the cut */
const slCap=new THREE.Group();deck.add(slCap);
/* p175: the cap is dished front to back (the finger sits in it), with softly rounded edges; the grip ridges ride the curve */
const dish=z=>.12-.022*(1-(z/.15)**2);
{const sh=new THREE.Shape();sh.moveTo(-.15,.02);sh.lineTo(.15,.02);for(let i=0;i<=24;i++){const z=.15-i/24*.3;sh.lineTo(z,dish(z))}sh.lineTo(-.15,.02);
 const g=new THREE.ExtrudeGeometry(sh,{depth:.4,bevelEnabled:true,bevelThickness:.03,bevelSize:.02,bevelSegments:5,curveSegments:8});g.rotateY(-Math.PI/2);g.translate(.2,0,0);smoothN(g);
 slCap.add(mesh(g,M.satin))}
/* p185: finer grip ridges following the dish, and the index line set into a dark channel across the middle */
for(const z of [-.112,-.081,-.05,.05,.081,.112]){const r=mesh(new RoundedBoxGeometry(.37,.01,.014,2,.0045),M.black);r.position.set(0,dish(z)+.0255,z);r.rotation.x=-Math.atan(.044*z/.0225);slCap.add(r)}
{const ch=mesh(new RoundedBoxGeometry(.41,.012,.04,2,.005),M.well);ch.position.y=dish(0)+.021;slCap.add(ch)}
const slIdx=mesh(new RoundedBoxGeometry(.4,.008,.014,2,.003),new THREE.MeshStandardMaterial({color:0xefece4,roughness:.5}));slIdx.position.y=dish(0)+.024;slCap.add(slIdx);
{const stem=mesh(new RoundedBoxGeometry(.05,.16,.09,2,.01),M.black);stem.position.y=-.05;slCap.add(stem)}
tag(slCap,'slider');tag(slot,'slider');shadowy(slCap);
shadowy(platter);shadowy(recSpin);shadowy(base);shadowy(rest);shadowy(cue);plinth.receiveShadow=true;

/* ---------- finish: black (default) or white ----------
   White follows the AT-LP120XBT-USB WH product photos: a gloss white plinth, everything you touch in black or near-black
   (tonearm, arm base, rest, cue, anti-skate dial, 45 adapter, START/STOP key), legends and logo printed in dark grey.
   Per the 3d-model checklist: near-white paint at or below #e0e0e0 (no self-glow), roughness .45+ on the big gloss top, and the black
   parts are paint (metalness .05), not half-metal. The platter, its strobe dots, the spindle and the feet are the same on both. Switching is live: materials change in place,
   the printed layers are redrawn, nothing is rebuilt. */
const FIN={
  black:{plinth:{lift:0x000000,env:1,color:0x141312,roughness:.78,clearcoat:.08,clearcoatRoughness:.6,bumpScale:.42,sheen:.25,sheenColor:0x3a3632},
    ink:{legend:'#bdb8ad',logo:'#dcd9d2',a:.85,w:500},capInk:'rgba(34,32,28,.92)',cap:0xd3cfc6,shadow:.5,ao:1},
  white:{plinth:{lift:0x000000,env:1.35,color:0xe0e0e0,roughness:.45,clearcoat:.55,clearcoatRoughness:.18,bumpScale:.12,sheen:0,sheenColor:0xffffff},
    ink:{legend:'#121211',logo:'#0d0d0d',a:1,w:600},capInk:'rgba(226,222,214,.94)',cap:0x161616,shadow:.34,ao:.62},
};
/* the dark parts the white finish uses in place of bright metal */
M.armDark=new THREE.MeshPhysicalMaterial({color:0x121212,metalness:.05,roughness:.45,clearcoat:.35,clearcoatRoughness:.25});
M.knobDark=new THREE.MeshPhysicalMaterial({color:0x1a1a19,metalness:.05,roughness:.45,clearcoat:.2,clearcoatRoughness:.35});
const asSide=asParts.k.material[1],asTop=asParts.tm;
/* swap rules per group: [from material, to material] while white */
const SWAPS=[[[base,armPitch,rest,cue],[[M.chrome,M.armDark]]],[[ad],[[M.alu,M.knobDark]]],[[asKnob],[[M.alu,M.knobDark]]]];
/* p183: set by the plate code: leaves plate mode (every mesh back on its own material) before a finish swaps them */
let preFinish=()=>{};
function swapMats(groups,pairs,white){groups.forEach(g=>g.traverse(o=>{if(!o.isMesh)return;
  if(o.userData.mat0===undefined)o.userData.mat0=o.material;
  const sw=m=>{for(const [a,b] of pairs)if(m===a)return b;return m};
  o.material=white?(Array.isArray(o.userData.mat0)?o.userData.mat0.map(sw):sw(o.userData.mat0)):o.userData.mat0}))}
let finish='black';
function applyFinish(f){preFinish();f=f==='white'?'white':'black';finish=f;const F=FIN[f],w=f==='white';
  const p=F.plinth;M.plinth.color.setHex(p.color);M.plinth.sheenColor.setHex(p.sheenColor);M.plinth.emissive.setHex(p.lift);
  Object.assign(M.plinth,{envMapIntensity:p.env,roughness:p.roughness,clearcoat:p.clearcoat,clearcoatRoughness:p.clearcoatRoughness,bumpScale:p.bumpScale,sheen:p.sheen});
  SWAPS.forEach(([g,pairs])=>swapMats(g,pairs,w));
  /* the anti-skate dial: knurl and turned top go dark too */
  asSide.color.setHex(w?0x1c1c1b:0xbdb9b0);asSide.metalness=w?.05:.9;asSide.roughness=w?.45:.36;
  if(asTop)asTop.color.setHex(w?0x2a2826:0xcfcbc3);asParts.sm.color.setHex(w?0x1e1d1c:0xcfcbc3);asParts.sm.metalness=w?.3:.9;
  asParts.im.color.setHex(w?0xefece4:0x1a1918); /* the index goes light on the dark dial */
  /* START/STOP and the tempo key: black caps with light ink */
  M.cap.color.setHex(F.cap);M.cap.metalness=w?.05:.85;M.capSide.color.setHex(w?0x0e0e0e:F.cap);M.capSide.metalness=w?.05:.9;M.capSide.roughness=w?.32:.3;
  Object.values(keys).forEach(k=>k.g.traverse(o=>{if(o.name==='ink'){const t=(o.userData.mat||o.material).map;t.userData.col=F.capInk;t.userData.draw()}}));
  Object.assign(INK,F.ink);decal.userData.draw();
  /* the shadow layers were tuned for a near-black top; on white they read heavier, so they back off */
  shCatch.material.opacity=F.shadow;recCatch.material.opacity=F.shadow;aoMat.opacity=F.ao;aoTop.material.opacity=w?.75:.9;
  document.body.classList.toggle('deckWhite',w);
  dirty=true;renderer.shadowMap.needsUpdate=true}
window.deckFinish=f=>{applyFinish(f);ls.set('ftb:finish',finish);return finish};
Object.defineProperty(window.deckFinish,'current',{get:()=>finish});
{const q=new URLSearchParams(location.search).get('finish');applyFinish(q||ls.get('ftb:finish')||'black')}

/* ---------- physical models ---------- */
const S={as:{a:0,v:0,drag:false,t:0,min:0,max:12,step:.25,kf:120,kd:300,c:22,px:7,val:()=>antiSkate,set:v=>{antiSkate=v;ls.set('ftb:as',v)}},
         cw:{a:0,v:0,drag:false,t:0,min:0,max:40,step:.1,kf:120,kd:260,c:20,px:5,val:()=>cwG,set:v=>{cwG=v;ls.set('ftb:cw',v)}},
         speed:{a:0,v:0,drag:false,t:0,min:0,max:2,step:1,kf:120,kd:150,c:18,px:18,home:0,val:()=>0,set:v=>{if(v)speedTry(v)}},
         sl:{p:vol,v:0,drag:false,t:vol,stuck:true,lastTick:Math.round(vol*20),wasEdge:0}};
for(const k of ['as','cw','speed']){const d=S[k];d.a=d.t=d.val()/d.step}
const pan=p=>Math.max(-1,Math.min(1,p.x/4.6));
const snd=(k,p,v=1)=>window.hwSnd?.(k,p?pan(p):0,v);
/* p157: what the last input was. Haptics only reach hands holding a touch screen, a pen or a gamepad; a mouse gets sound and motion */
let inputType='mouse';
const haptic=(ms,s=.4)=>{if(inputType==='touch'||inputType==='pen')window.buzz?.(ms);try{const gp=[...(navigator.getGamepads?.()||[])].find(g=>g&&g.vibrationActuator);gp?.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:s,weakMagnitude:s*.6})}catch{}};

/* push-switch: pre-travel against the spring, a snap at the actuation point, a soft bottom-out */
function keyDown(name,e){const k=keys[name];k.held=true;k.letGo=false;k.pressure=e.pressure&&e.pointerType!=='mouse'?e.pressure:.5;k.phase='pre'}
function keyUp(name){const k=keys[name];if(k.x<.55)k.letGo=true;else k.held=false}
function stepKey(name,k,dt){
  const tgt=k.held?1:0;
  if(k.held){
    if(k.x<.55){k.x=Math.min(.55,k.x+dt*(2.2+k.pressure*6));if(k.x>=.55){snd("press",k.g.position,1);haptic(14,.5);actuate(name);if(k.letGo){k.letGo=false;k.held=false}}}
    else if(k.x<1){k.x=Math.min(1,k.x+dt*28);if(k.x>=1)snd('bottom',k.g.position,.7)}
  }else if(k.x>0){
    const before=k.x;k.x=Math.max(0,k.x-dt*(k.x>.45?26:7));
    if(before>.45&&k.x<=.45){snd('release',k.g.position,.8);haptic(6,.25)}
  }
  k.cap.position.y=-.05*k.x;
}
function actuate(name){
  if(name==='start')window.startStop?.();
  else if(name==='tempo')toggleTempo();
}
/* rotary dial: follows your drag through a spring, but every notch pulls it in and resists leaving */
function stepDial(d,dt,onTurn){
  const n=8;const h=dt/n;
  for(let i=0;i<n;i++){
    let f=-d.kd*Math.sin(2*Math.PI*d.a)/(2*Math.PI)-d.c*d.v;
    if(d.drag)f+=d.kf*(d.t-d.a);else if(d.wt!=null)f+=d.kf*(d.wt-d.a);else if(d.home!=null)f+=-45*(d.a-d.home);
    d.v+=f*h;d.a+=d.v*h;
    /* p157: the end stop clicks once, when the dial arrives. Held past the end it rests against the stop in silence
       (it used to re-hit the stop every frame, a rattling loop of clicks) */
    const edge=d.a<=d.min?-1:d.a>=d.max?1:0;
    if(edge){d.a=edge<0?d.min:d.max;if(d.edge!==edge&&d.edge!=null){snd('stop',onTurn.p,Math.min(.6,.25+Math.abs(d.v)*.05));haptic(10,.5)}d.edge=edge;d.v=0}
    else if(d.a>d.min+.08&&d.a<d.max-.08)d.edge=0;else if(d.edge==null)d.edge=0;
  }
  if(d.wt!=null&&!d.drag&&performance.now()-d.wtT>700)d.wt=null;
  /* hysteresis: a notch only changes once the dial is well past halfway, so it can't chatter between two */
  const notch=d.notch==null||Math.abs(d.a-d.notch)>.62?Math.round(d.a):d.notch;
  if(notch!==d.notch){if(d.notch!=null){snd('detent',onTurn.p,Math.min(1,.5+Math.abs(d.v)*.08));haptic(5,.3)}d.notch=notch;d.set(+(notch*d.step).toFixed(2))}
}
/* p157: the volume fader has weight. It trails your hand through a heavy, well-damped spring and needs a push to break away.
   Three detents (bottom, halfway, top) pull it in magnetically over a short range, hold it, and take a firmer push to leave */
const SL_DET=[0,.5,1],SL_R=.07;
const slNear=p=>SL_DET.reduce((b,d)=>Math.abs(p-d)<Math.abs(p-b)?d:b,0);
function stepSlider(s,dt){
  const near=slNear(s.p),dd=s.p-near,seated=Math.abs(dd)<.01;
  if(s.drag){
    const gap=s.t-s.p;
    const pulled=!seated&&Math.abs(dd)<SL_R*.7;   /* inside a magnet's reach friction gives way: the notch finishes the move */
    if(s.stuck&&!pulled&&Math.abs(gap)<(seated?.065:.022)){s.v=0}   /* holding: friction, or a detent holding on, stops it dead */
    else{s.stuck=false;s.v+=(gap*300-s.v*30)*dt}
    /* the magnet: strongest right at the notch, gone at SL_R */
    if(Math.abs(dd)<SL_R&&Math.abs(dd)>.0005){const k=1-Math.abs(dd)/SL_R;s.v+=-Math.sign(dd)*k*k*9*dt}
  }else{const gap=vol-s.p;s.v+=(gap*200-s.v*24)*dt}
  if(Math.abs(dd)<.02)s.v*=Math.max(0,1-dt*14);   /* settles into a notch without ringing */
  s.p+=s.v*dt;
  if(s.p<=0||s.p>=1){const edge=s.p<=0?-1:1;s.p=Math.min(1,Math.max(0,s.p));if(Math.abs(s.v)>.3&&s.wasEdge!==edge){snd('stop',slTop,.7);haptic(12,.6)}s.wasEdge=edge;s.v=0}else if(s.p>.02&&s.p<.98)s.wasEdge=0;
  /* seating into the halfway notch is felt: a firmer click than the ticks */
  const inMid=Math.abs(s.p-.5)<.006;if(inMid&&!s.inMid&&s.drag){snd('detent',slTop,.9);haptic(10,.45)}s.inMid=inMid;
  const tick=Math.round(s.p*20);if(tick!==s.lastTick){s.lastTick=tick;if(tick!==10&&tick!==0&&tick!==20&&s.drag){snd('tick',slTop,.35);haptic(3,.15)}}
  if(s.drag){const v=Math.abs(s.p-slNear(s.p))<.01?slNear(s.p):s.p;if(Math.abs(v-vol)>.0005)window.setVol?.(v)}   /* seated means exactly 0, half or full */
  if(Math.abs(s.v)<.02&&s.drag)s.stuck=true;
}

/* ---------- picking + input ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
/* p157: decorative hardware (screws, collars, the bearing block) is not a control: no pointer, no press. Clicks fall through to what is behind */
const pickables=[];deck.traverse(o=>{if(o.isMesh&&o.userData.ctrl&&o.name!=='decor')pickables.push(o)});
function pick(e){const r=cv.getBoundingClientRect();ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,cam);const h=ray.intersectObjects(pickables,false)[0];return h?h.object.userData.ctrl:null}
const toScreen=v=>{const p=v.clone().project(cam),r=cv.getBoundingClientRect();return{x:r.left+(p.x+1)/2*r.width,y:r.top+(1-p.y)/2*r.height}};
let act=null;
cv.addEventListener('pointerdown',e=>{
  const c=pick(e);if(!c)return;e.preventDefault();cv.setPointerCapture(e.pointerId);
  if(window.lastPtr!==undefined)window.lastPtr=e.pointerType;inputType=e.pointerType||'mouse';
  /* a fingertip is coarse and a pen is between: they travel further per notch than a mouse */
  act={c,y0:e.clientY,x0:e.clientX,t0:performance.now(),k:inputType==='touch'?1.8:inputType==='pen'?1.3:1};
  if(keys[c])keyDown(c,e);
  else if(c==='as'||c==='cw'||c==='speed'){const d=S[c];d.drag=true;d.t0=d.a;d.t=d.a;snd('grab',c==='as'?asP:c==='speed'?spP:PV,.6)}
  else if(c==='slider'){const s=S.sl;s.drag=true;s.stuck=true;s.t=s.p;snd('grab',slTop,.6);sliderFrom(e)}
  else if(c==='cue'||c==='arm'){snd('lever',cueP,1);haptic(12,.5);toggleNeedle?.()}
  else if(c==='adapter'){adapterPop=1;snd('pop',adP,.8);haptic(8,.3)}
});
function sliderFrom(e){const a=toScreen(new THREE.Vector3(slBot.x,.15,slBot.z)),b=toScreen(new THREE.Vector3(slTop.x,.15,slTop.z));
  const dx=b.x-a.x,dy=b.y-a.y,t=((e.clientX-a.x)*dx+(e.clientY-a.y)*dy)/(dx*dx+dy*dy);S.sl.t=Math.min(1.02,Math.max(-.02,t))}
let hoverE=null,hoverQ=false;
cv.addEventListener('pointermove',e=>{
  if(!act){hoverE=e;if(!hoverQ){hoverQ=true;requestAnimationFrame(()=>{hoverQ=false;if(act)return;const c=pick(hoverE);cv.style.cursor=c?(c==='slider'?'grab':c==='as'||c==='cw'||c==='speed'?'ns-resize':'pointer'):'default'})}return}
  if(act.c==='as'||act.c==='cw'||act.c==='speed'){const d=S[act.c];d.t=Math.max(d.min-.35,Math.min(d.max+.35,d.t0+(act.y0-e.clientY)/(d.px*act.k)))}
  else if(act.c==='slider'){cv.style.cursor='grabbing';sliderFrom(e)}
});
const end=e=>{if(!act)return;const c=act.c;
  if(keys[c])keyUp(c);
  else if(c==='as'||c==='cw'||c==='speed'){S[c].drag=false}
  else if(c==='slider'){const sl=S.sl;sl.drag=false;sl.stuck=true;const n=slNear(sl.p);window.setVol?.(Math.abs(sl.p-n)<SL_R*.6?n:Math.round(sl.p*20)/20)}   /* let go near a detent and it pulls in; anywhere else it settles on the nearest 5% tick, where the cap has a Cycles frame */   /* let go near a detent and it pulls in */
  act=null;cv.style.cursor='default'};
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
/* p157: wheel and trackpad. Scroll is gathered and spent one notch per step (a mouse wheel click, or a trackpad's worth of
   travel), so a trackpad's stream of tiny deltas can't spin a dial or flood it with clicks */
let wheelAcc=0,wheelC='',wheelT=0;
cv.addEventListener('wheel',e=>{const c=pick(e);if(c!=='as'&&c!=='cw'&&c!=='slider')return;e.preventDefault();
  const now=performance.now();if(c!==wheelC||now-wheelT>400)wheelAcc=0;wheelC=c;wheelT=now;inputType='mouse';
  wheelAcc+=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);
  while(Math.abs(wheelAcc)>=60){const dir=-Math.sign(wheelAcc);wheelAcc+=dir*60;
    if(c==='slider')window.setVol?.(Math.max(0,Math.min(1,Math.round((vol+dir*.05)*20)/20)));
    else{const d=S[c];d.wt=Math.max(d.min,Math.min(d.max,Math.round(d.wt??d.a)+dir));d.wtT=now}}},{passive:false});
let adapterPop=0;

/* keyboard / other UI presses animate the real switches too */
Object.defineProperty(window,'D3quietVol',{get:()=>true,configurable:true});
window.D3={stats:{frames:0,renders:0},redraw:()=>{dirty=true},get views(){return views},pick,keys,S,where:n=>toScreen(keys[n].g.getWorldPosition(new THREE.Vector3())),pressVisual(name){const k=keys[name];if(!k)return;k.held=true;k.pressure=.9;setTimeout(()=>{k.held=false},140)}};
addEventListener('keydown',e=>{if((e.key==='s'||e.key==='S')&&!document.querySelector('#player').hidden&&!e.repeat){const k=keys.start;k.x=.56;k.held=true;setTimeout(()=>k.held=false,120)}},true);

/* occlusion pools under every part that stands on the plinth */
/* the fixed parts' occlusion is baked (aoTop); only the slider cap, which moves, keeps a live pool */
const slAo=aoPool(slCap.position,.3,.6);

/* ---------- camera rigs: a fixed three-quarter view, or straight down ---------- */
const views={top:{pos:new THREE.Vector3(0,19.2,3.44),look:new THREE.Vector3(0,0,.05),fov:28,lite:{exp:.92,env:.36,key:2.2,fill:.12,kx:-5,ky:11,kz:6}},
             persp:{pos:new THREE.Vector3(0,12.35,12.6),look:new THREE.Vector3(0,-1.05,.22),fov:31.5,lite:{exp:1.06,env:.66,key:2.15,fill:.22,kx:-5,ky:11,kz:6}},
             /* p152 isometric: 45° round, 35.26° down (the true-iso angle); ~92 units back on a 7° lens, so parallel edges stay parallel.
                p155: same key light as 3D (the shadows are tuned to it), but far less environment and exposure: from this high angle the plinth mostly mirrors the studio, which washed it out */
             iso:{pos:new THREE.Vector3(-52.8,51.8,53),look:new THREE.Vector3(0,-1,.2),fov:7,lite:{exp:.9,env:.34,key:2.3,fill:.08,kx:-5,ky:11,kz:6}}};
const rig=()=>view3d?(window.camIso?'iso':'persp'):'top';
const lite={...views.persp.lite};
function setLite(a,b,e){for(const k in lite)lite[k]=a[k]+(b[k]-a[k])*e;renderer.toneMappingExposure=lite.exp;scene.environmentIntensity=lite.env*ENVK;key.intensity=lite.key;fill.intensity=lite.fill;key.position.set(lite.kx,lite.ky,lite.kz)}
let camFrom=null,camT=1;const camCur={pos:new THREE.Vector3(),look:new THREE.Vector3(),fov:30};
function applyView(name,instant){const v=views[name];if(instant||!camFrom){camCur.pos.copy(v.pos);camCur.look.copy(v.look);camCur.fov=v.fov;camFrom={pos:v.pos.clone(),look:v.look.clone(),fov:v.fov,lite:{...v.lite},to:v};camT=1;setLite(v.lite,v.lite,1)}else{camFrom={pos:camCur.pos.clone(),look:camCur.look.clone(),fov:camCur.fov,lite:{...lite},to:v};camT=0}}
applyView(rig(),true);
const use3d=v=>{document.body.classList.toggle('webgl',!!v);cv.style.display=v?'':'none';if(!v){try{paintAS();paintCW()}catch{}}else{for(const k of ['as','cw']){const d=S[k];d.a=d.t=d.val()/d.step;d.v=0}S.sl.p=vol;S.sl.v=0}};
/* p181: reveal. Compiling ~40 shaders one by one froze the page for ~2.7 s; compileAsync hands them to the driver in parallel
   (KHR_parallel_shader_compile) and resolves when all are linked. Then one render (shadow programs), then the canvas fades
   in over the CSS deck, which fades out under it; only when that is done does body.webgl hide the CSS deck for good */
/* p182 hybrid: the fixed deck is a Cycles render (a plate per view and finish); three.js draws only what moves, over it.
   MOVERS travel, so they stay out of the plate and keep live shadows. SPINNERS turn or light up in place: drawn live,
   but in the plate as invisible shadow casters, so their contact shadows are Cycles' */
const MOVERS=[armYaw,cueArm,slCap,clip];
const SPINNERS=[platter,recGroup,lens,spill,...Object.values(leds)];
/* p188: every part that moves, turns or lights up has Cycles frames. Each entry is a control or a cluster of neighbours
   rendered together (states multiply: START/STOP up or down x motor off or on is 4 frames). frame() names the state the
   part is resting in, or -1 while anything in it is moving; then it is drawn live and hands back when it settles.
   pose(i) puts the scene in state i (the export uses it). Frames carry alpha, cut where the part changes the picture
   (rendered against the same scene without it), so frames that overlap never paint stale pixels over each other.
   z orders the layers: the record under the arm under the small controls. live: a mover, whose shadows are live while
   it moves and in the frame while it rests. inPlate: rests exactly as in the plate itself (the speed knob springs back) */
/* a part showing its Cycles frame wears the depth-only stand-in; its own material (still animated) is kept in userData.mat */
const own=o=>o.userData.mat||o.material;
const near=(a,b,e=.002)=>Math.abs(a-b)<e,lit=()=>!!motorOn?.();
const REC_Y=.333;
const CTL=[
  {k:'rec',z:0,gs:[record,recLip],n:1,pad:.1,show:[recTop,recCatch],
    frame:()=>flipT<0&&near(recGroup.position.y,REC_Y,.006)&&recGroup.rotation.x===0?0:-1,pose:()=>{recGroup.position.y=REC_Y;recGroup.rotation.set(0,0,0)}},
  {k:'arm',z:1,gs:[armYaw,cueArm,clip],n:1,pad:.1,live:1,
    frame:()=>lift>.999&&near(armPhi,REST,.03)&&clipA>.998&&near(cueA,.5,.003)?0:-1,
    pose:()=>{armYaw.rotation.y=-REST*deg;armPitch.rotation.z=.043;cueArm.rotation.x=.5;clip.rotation.x=0}},
  {k:'L',z:2,gs:[keys.start.cap,lens,leds.s33,leds.s45,leds.s78],n:4,pad:.3,hide:[spill],
    frame:()=>{const x=keys.start.x,m=lit();return (x===0||x===1)&&near(own(lens).emissiveIntensity,m?1.15:0,.01)?x*2+(m?1:0):-1},
    pose:i=>{keys.start.cap.position.y=-.05*(i>>1);own(lens).emissiveIntensity=i&1?1.15:0;own(leds.s33).emissiveIntensity=i&1?1.3:0}},
  {k:'R',z:2,gs:[keys.tempo.cap,leds.t8,leds.t16],n:4,pad:.35,
    frame:()=>{const x=keys.tempo.x;return x===0||x===1?x*2+(tempoR===16?1:0):-1},
    pose:i=>{keys.tempo.cap.position.y=-.05*(i>>1);own(leds.t8).emissiveIntensity=i&1?0:2;own(leds.t16).emissiveIntensity=i&1?2:0}},
  {k:'speed',z:2,gs:[spKnob],n:1,inPlate:1,frame:()=>!S.speed.drag&&Math.abs(S.speed.a)<.004&&Math.abs(S.speed.v)<.02?0:-1,pose:()=>{spKnob.rotation.y=40*deg}},
  {k:'as',z:2,gs:[asKnob],n:13,pad:.55,rest:1,
    frame:()=>{const a=S.as.a,i=Math.round(a);return !S.as.drag&&Math.abs(a-i)<.004&&Math.abs(S.as.v)<.02?Math.max(0,Math.min(12,i)):-1},
    pose:i=>{asKnob.rotation.y=-(-135+i*.25*90)*deg}},
  {k:'sl',z:2,gs:[slCap],n:21,pad:.08,live:1,hide:[slAo],
    frame:()=>{const s=S.sl,i=Math.round(s.p*20);return !s.drag&&Math.abs(s.p-i/20)<.003&&Math.abs(s.v)<.02?i:-1},
    pose:i=>{slCap.position.set(slTop.x,0,slBot.z+(slTop.z-slBot.z)*i/20)}}];
/* the plate sits under the canvas, in the same box, so the two line up pixel for pixel. It shows only with the camera at rest;
   while a view change glides, the whole deck is drawn live as before */
const plateEl=new Image();plateEl.className='deckplate';plateEl.alt='';plateEl.decoding='async';wrap.insertBefore(plateEl,cv);
const plates={},plateURL=k=>'assets/plates/'+k+'.webp';
const getPlate=k=>plates[k]||(plates[k]=(()=>{const i=new Image();i.src=plateURL(k);return i.decode().then(()=>i,()=>null)})());
const under=(o,l)=>{for(let p=o;p;p=p.parent)if(l.includes(p))return true;return false};
const depthOnly=new THREE.MeshBasicMaterial({colorWrite:false});
/* three sorts opaque draws by material before distance, so a stand-in could come after a live part behind it and not hide it:
   stand-ins go first (renderOrder -1) */
const wear=(o,on)=>{o.material=on?depthOnly:o.userData.mat;o.renderOrder=on?-1:o.userData.ro};
let plateParts=null;
const CTLG=CTL.flatMap(c=>c.gs);
const collectPlate=()=>{const P={fixed:[],spin:[],hide:[platShadow,aoTop,drop],only:[]};
  for(const c of CTL){c.meshes=[];for(const g of c.gs)g.traverse(o=>{if(o.isMesh&&!o.userData.plateOnly&&!o.userData.liveAlways&&![].concat(o.material).some(m=>m.isShadowMaterial)){o.userData.mat=o.material;o.userData.ro=o.renderOrder;c.meshes.push(o)}})} /* the baked floor AO stays: it grounds the deck harder than the Cycles catcher alone */
  deck.traverse(o=>{if(!o.isMesh||P.hide.includes(o))return;if(o.userData.plateOnly){if(!o.userData.manual&&!CTL.some(c=>c.show?.includes(o)))P.only.push(o);return}
    if(under(o,CTLG)||under(o,MOVERS))return;const ms=[].concat(o.material);
    if(ms.some(m=>m.isShadowMaterial)||o===slAo)return;                        /* live shadows of the movers; the slider cap's own pool */
    if(o.userData.plateFixed){P.fixed.push(o);return}                          /* round parts that look the same at any angle */
    if(under(o,SPINNERS)){if(!ms.some(m=>m.isMeshBasicMaterial))P.spin.push(o);return}
    if(ms.some(m=>m.isMeshBasicMaterial||m.transparent)){P.hide.push(o);return} /* baked AO, decals: all in the plate */
    P.fixed.push(o)});
  P.fixed.forEach(o=>{o.userData.mat=o.material;o.userData.ro=o.renderOrder});return P};
let plateOn=false,plateKey='';
const ctlShadow=c=>{const cast=c.live?!c.shown:!plateOn;for(const o of c.meshes)if(o.name!=='ink')o.castShadow=cast};
preFinish=()=>{setPlate(false);for(const c of CTL)if(c.shown){c.shown=false;c.meshes.forEach(o=>wear(o,false));c.show?.forEach(o=>o.visible=false);c.hide?.forEach(o=>o.visible=true)}plateParts=null};
function setPlate(on){if(on===plateOn)return;plateOn=on;plateParts??=collectPlate();const P=plateParts;
  P.fixed.forEach(o=>{wear(o,on);o.castShadow=!on});P.spin.forEach(o=>o.castShadow=!on);P.hide.forEach(o=>o.visible=!on);
  P.only.forEach(o=>o.visible=on);for(const c of CTL)ctlShadow(c);
  plateEl.classList.toggle('on',on);renderer.shadowMap.needsUpdate=true;dirty=true}
/* frames: one atlas per view and finish, a row per control; controls.json says where each crop sits in the plate */
let ctlMeta=null;fetch('assets/plates/controls.json').then(r=>r.ok?r.json():null).then(j=>{ctlMeta=j;dirty=true},()=>{});
for(const c of [...CTL].sort((a,b)=>a.z-b.z)){if(c.inPlate)continue;c.el=document.createElement('div');c.el.className='deckctl';wrap.insertBefore(c.el,cv)}
const atlases={},getAtlas=u=>atlases[u]||(atlases[u]=(()=>{const i=new Image();i.src='assets/plates/'+u;return i.decode().then(()=>u,()=>null)})());
let atlasReady='';
function syncCtl(){const k=plateKey,m=ctlMeta?.views?.[k],ok=!!m&&atlasReady===m.atlas;
  if(m&&atlasReady!==m.atlas)getAtlas(m.atlas).then(u=>{if(u&&ctlMeta.views[plateKey]?.atlas===u){atlasReady=u;dirty=true}});
  for(const c of CTL){const i=plateOn?c.frame():-1,r=ok&&m.ctl[c.k];let shown=false;
    if(i>=0){if(c.inPlate)shown=true;else if(r&&i<r.n){
      if(c.el.dataset.k!==k){const st=c.el.style,PW=ctlMeta.W,PH=ctlMeta.H;   /* the crop's place in the plate box (108% x 110% of the wrap, offset -4%, -6%) */
        st.left=(-4+r.x/PW*108)+'%';st.top=(-6+r.y/PH*110)+'%';st.width=r.w/PW*108+'%';st.height=r.h/PH*110+'%';
        st.backgroundImage='url(assets/plates/'+m.atlas+')';st.backgroundSize=(m.AW/r.w*100)+'% '+(m.AH/r.h*100)+'%';c.el.dataset.k=k;c.el.dataset.i=''}
      if(c.el.dataset.i!==String(i)){c.el.style.backgroundPosition=(m.AW>r.w?i*r.w/(m.AW-r.w)*100:0)+'% '+(m.AH>r.h?r.ry/(m.AH-r.h)*100:0)+'%';c.el.dataset.i=i}
      shown=true}}
    if(c.el&&c.el.classList.contains('on')!==(shown&&!c.inPlate))c.el.classList.toggle('on',shown);
    if(shown!==!!c.shown){c.shown=shown;c.meshes?.forEach(o=>wear(o,shown));c.show?.forEach(o=>o.visible=shown);c.hide?.forEach(o=>o.visible=!shown);ctlShadow(c);renderer.shadowMap.needsUpdate=true;dirty=true}}
  /* the strobe tint over the plate's band, live, only while the lamp's own frame (which has Cycles' red light in it) is off */
  const tv=plateOn&&!CTL[2].shown&&strobeU.value>.002;if(rimTint.visible!==tv){rimTint.visible=tv;dirty=true}}
function syncPlate(){const k=rig()+'_'+finish;
  if(k!==plateKey){plateKey=k;setPlate(false);getPlate(k).then(i=>{if(i&&plateKey===k){plateEl.src=i.src;dirty=true}})}
  const want=camT>=1&&plateEl.complete&&plateEl.naturalWidth>0&&plateEl.src.endsWith(plateURL(k));
  if(want!==plateOn)setPlate(want);
  if(plateParts)syncCtl()}
window.__DBG={tick:t=>frame(t??performance.now()),THREE,CTL,setPlate,scene,deck,cam,renderer,views,lite,key,fill,rimL,MOVERS,SPINNERS,FLOOR,HDR_ROT,HDR_KEY,HDR_SCRIM,get ENVK(){return ENVK},applyView,M,wrap,get finish(){return finish},armYaw,slCap,cueArm,clip,plinth,recGroup,keys,spKnob,asKnob,S,lens,leds,set dirty(v){dirty=v}};/*DBG*/
let ready=false;
const reveal=()=>{if(ready)return;ready=true;dirty=true;
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;document.body.classList.add('glin');
  const kf=[{opacity:0,transform:'translateY(14px) scale(.985)'},{opacity:1,transform:'none'}],o={duration:calm?1:760,easing:'cubic-bezier(.16,.84,.24,1)',fill:'forwards'};
  const a=cv.animate(kf,o),pa=plateEl.animate(kf,o); /* the plate rises with the canvas, so the two stay locked together */
  a.finished.then(()=>{cv.style.opacity='';a.cancel();pa.cancel();
    /* the other plates (~120 KB each) come down in the background, so a view or finish change finds its plate ready */
    (window.requestIdleCallback||setTimeout)(()=>{for(const v of ['persp','iso','top'])for(const f of ['black','white'])getPlate(v+'_'+f);
      for(const v of ['persp','iso','top']){const m=ctlMeta?.views?.[v+'_'+finish];if(m)getAtlas(m.atlas)}});   /* and this finish's frame atlases (~400 KB a view) */use3d(true);document.body.classList.remove('glin')})};
/* textures upload in ~10 ms slices per frame (the 4096 decal alone is ~100 ms and goes in a frame of its own), so no frame carries them all */
const uploads=()=>{const ts=new Set();scene.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k in m){const v=m[k];if(v&&v.isTexture&&!v.isRenderTargetTexture)ts.add(v)}});return [...ts]};
const drip=q=>new Promise(r=>{const step=()=>{const t0=performance.now();while(q.length&&performance.now()-t0<10){try{renderer.initTexture(q.shift())}catch{}}q.length?requestAnimationFrame(step):r()};step()});
envReady.then(()=>renderer.compileAsync(scene,cam)).catch(()=>{}).then(()=>Promise.race([getPlate(rig()+'_'+finish),new Promise(r=>setTimeout(r,3000))])).then(()=>drip(uploads())).then(()=>requestAnimationFrame(()=>{syncPlate();renderer.shadowMap.needsUpdate=true;renderer.render(scene,cam);requestAnimationFrame(reveal)}));
setTimeout(reveal,9000);
/* both views render the model; switching glides the camera between the three-quarter rig and straight down */
const origSetView=window.setView;window.setView=v=>{const was=view3d;origSetView(v);if(was!==v)applyView(rig());dirty=true};
const origSetIso=window.setIso;window.setIso=v=>{const was=window.camIso;origSetIso(v);if(was!==v&&view3d)applyView(rig());dirty=true};
window.paintViewBtn?.();

/* ---------- the flip, done properly in 3D ---------- */
let flipT=-1,flipRes=null,flipDir=1,fk=0;const fkLook=new THREE.Vector3();
/* p184: the camera eases back during a flip, but it never moves: it only turns and widens. That is a pure homography of the image,
   so the Cycles plate and the anti-skate strip are warped by the same matrix3d and stay locked to the live record, arm and controls */
const baseCam=cam.clone(),hv=new THREE.Vector3();let warped=false;
const homog=(s,d)=>{const A=[];for(let i=0;i<4;i++){const[x,y]=s[i],[u,v]=d[i];A.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])}
  for(let c=0;c<8;c++){let p=c;for(let r=c+1;r<8;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];
    for(let r=0;r<8;r++)if(r!==c){const f=A[r][c]/A[c][c];for(let k=c;k<9;k++)A[r][k]-=f*A[c][k]}}
  return A.map((r,i)=>r[8]/r[i])};
function warpEl(el,ox,oy,src,dst,W,H){if(!el)return;const o=[el.offsetLeft-ox,el.offsetTop-oy],
  px=p=>[(p[0]+1)/2*W-o[0],(1-p[1])/2*H-o[1]],[a,b,c,d,e,f,g,h]=homog(src.map(px),dst.map(px));
  el.style.transformOrigin='0 0';el.style.transform=`matrix3d(${a},${d},0,${g},${b},${e},0,${h},0,0,1,0,${c},${f},0,1)`}
function warpPlate(){
  if(!fk||!plateOn){if(warped){warped=false;for(const el of [plateEl,...CTL.map(c=>c.el)])if(el){el.style.transform='';el.style.transformOrigin=''}}return}
  baseCam.aspect=cam.aspect;baseCam.fov=camCur.fov;baseCam.position.copy(camCur.pos);baseCam.lookAt(camCur.look);baseCam.updateProjectionMatrix();baseCam.updateMatrixWorld();cam.updateMatrixWorld();
  const src=[[-.8,-.8],[.8,-.8],[.8,.8],[-.8,.8]],dst=src.map(([x,y])=>{hv.set(x,y,.5).unproject(baseCam).project(cam);return[hv.x,hv.y]}),
    W=plateEl.offsetWidth,H=plateEl.offsetHeight,ox=plateEl.offsetLeft,oy=plateEl.offsetTop;
  for(const el of [plateEl,...CTL.map(c=>c.el)])warpEl(el,ox,oy,src,dst,W,H);warped=true}
/* in the plate the record's shadow is baked where it rests; once it lifts off it casts live onto the deck, and stops again on landing */
const recCast=on=>recSpin.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial)o.castShadow=on||!plateOn});
const origFlip=window.flipRecord;window.flipRecord=(fromSide,toSide)=>new Promise(res=>{drawFace(faceB,toSide);flipT=0;flipRes=res;flipDir=Math.random()<.5?1:-1;recCast(true);snd('grab',PC,.5)});
const origSetup=window.setupRecord;window.setupRecord=function(){origSetup.apply(this,arguments);loadCover();drawFaces()};
/* the zoom transitions land on the projected record */
const origDeckRect=window.deckRect;window.deckRect=()=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const c=PC.clone();c.y=.345;
  for(let i=0;i<32;i++){const a=i/32*Math.PI*2,p=toScreen(new THREE.Vector3(c.x+3.31*PS*Math.cos(a),c.y,c.z+3.31*PS*Math.sin(a)));x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
  return{cx:(x0+x1)/2,cy:(y0+y1)/2,r:(x1-x0)/2,ry:(y1-y0)/2}};
/* p172: the whole turntable on screen (the plinth's eight corners), so the orb glow sits behind the player, not just the record */
window.deckBodyRect=()=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const x of[-4.66,4.66])for(const z of[-3.76,3.76])for(const y of[-.45,.45]){const p=toScreen(plinth.localToWorld(new THREE.Vector3(x,y,z)));x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
  return{cx:(x0+x1)/2,cy:(y0+y1)/2,w:(x1-x0)/2,h:(y1-y0)/2}};

/* ---------- frame ---------- */
function resize(){const r=wrap.getBoundingClientRect();if(!r.width)return;renderer.setSize(r.width,r.height,false);cam.aspect=r.width/r.height;cam.updateProjectionMatrix();dirty=true}
new ResizeObserver(resize).observe(wrap);resize();
let last=performance.now(),cueA=0,clipA=0,lastDraw=0,lastRot=NaN,lastSig=[],shadowSig=[];
const playerEl=document.querySelector('#player');
/* render on demand: physics steps every frame, the GPU only draws when something visibly changed */
const sigOf=()=>[armYaw.rotation.y,armPitch.rotation.z,recGroup.position.y,recGroup.rotation.x,recGroup.rotation.z,cam.position.x,cam.position.y,cam.position.z,cam.fov,
  own(lens).emissiveIntensity,own(leds.s33).emissiveIntensity,own(leds.t8).emissiveIntensity,own(leds.t16).emissiveIntensity,
  clip.rotation.x,cueArm.rotation.x,asKnob.rotation.y,spKnob.rotation.y,slCap.position.z,cwRing.rotation.x,puck.position.y,...Object.values(keys).map(k=>k.cap.position.y)];
const differs=(a,b,eps)=>{if(a.length!==b.length)return true;for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>eps)return true;return false};
const flipBtn=document.querySelector('#flipBtn');
function frame(now){
  requestAnimationFrame(frame);
  const rdt=Math.min(.25,(now-last)/1000),dt=Math.min(.05,rdt);last=now;if(!ready)return; /* rdt: real time, so the flip keeps its length on a slow machine */
  window.D3&&D3.stats.frames++;
  if(document.hidden||playerEl.hidden){dirty=true;return}
  if(album&&album.cover!==coverSrc)loadCover();
  // camera
  if(camT<1){camT=Math.min(1,camT+dt/1.1);const e=camT<.5?4*camT**3:1-(-2*camT+2)**3/2;
    camCur.pos.lerpVectors(camFrom.pos,camFrom.to.pos,e);camCur.look.lerpVectors(camFrom.look,camFrom.to.look,e);{/* p152: hold the framed size steady while distance and lens trade off (a dolly-zoom), so 3D↔Iso doesn't shrink mid-glide */
      const hh=(p,l,f)=>Math.tan(f*Math.PI/360)*p.distanceTo(l),h=hh(camFrom.pos,camFrom.look,camFrom.fov)+(hh(camFrom.to.pos,camFrom.to.look,camFrom.to.fov)-hh(camFrom.pos,camFrom.look,camFrom.fov))*e;
      camCur.fov=Math.atan(h/camCur.pos.distanceTo(camCur.look))*360/Math.PI}setLite(camFrom.lite,camFrom.to.lite,e)}
  /* p176: the depth range follows the camera. Iso sits ~92 units back, and with the near plane left at .1 the depth buffer could not
     separate the played overlay from the record .0008 below it, so the two fought as the record turned */
  {const dd=camCur.pos.distanceTo(camCur.look);cam.near=Math.max(.1,dd-16);cam.far=dd+40}
  cam.position.copy(camCur.pos);cam.fov=camCur.fov+fk*((camCur.fov<25?camCur.fov*1.37:Math.max(camCur.fov,43))-camCur.fov);cam.updateProjectionMatrix();cam.lookAt(fk?fkLook.copy(camCur.look).setY(camCur.look.y+fk*2.1):camCur.look);
  warpPlate();
  // platter + record: same angle as the logic, plus a hair of warp
  const ra=-recAngle*deg;platter.rotation.y=ra;recSpin.rotation.y=ra;
  const sp=recSpeed/200;recGroup.position.y=flipT<0?.333+.004*sp*Math.sin(recAngle*deg*2):recGroup.position.y;
  // played region, like the 2D view: accent wash from the edge in to the needle
  {const ac=(getComputedStyle(document.documentElement).getPropertyValue('--accent')||'#c4702a').trim();if(ac!==playedAccent){playedAccent=ac;try{playedMat.uniforms.c.value.setStyle(ac)}catch{}dirty=true}
    let pr=0;try{pr=mounted&&sides?.length?(pendingFlip?1:sideProgress()):0}catch{}
    const r0=rAt(Math.max(0,Math.min(1,pr)))/331,vis=pr>.0005&&flipT<0;
    if(vis!==played.visible||Math.abs(r0-playedMat.uniforms.r0.value)>.0004){played.visible=vis;playedMat.uniforms.r0.value=r0;playedMat.uniforms.r1.value=(R_OUT+1)/331;dirty=true}}
  // strobe: with the lamp on and the platter locked at 33⅓, the dots look frozen
  const on=motorOn?.();
  rim.rotation.y=0; // rim turns with the platter, same as the top view
  own(lens).emissiveIntensity+=((on?1.15:0)-own(lens).emissiveIntensity)*Math.min(1,dt*8);
  strobeU.value=own(lens).emissiveIntensity/1.15*.85;{const tp=rig()==='top',e=Math.min(1,dt*6);strobeG.value+=((tp?2.2:7)-strobeG.value)*e;strobeR.value+=((tp?.28:.45)-strobeR.value)*e;
   spill.material.opacity=strobeU.value*(tp?.38:.5)}lamp.getWorldPosition(lampW.value);
  own(leds.s33).emissiveIntensity=on?1.3:0;
  // flip
  if(flipT>=0){flipT=Math.min(1,flipT+rdt/(window.FLIP_S||1.9));const t=flipT;
    /* p146: the flip as a showpiece, one unbroken move. Lift (0–.2), side A tilts to the camera (.1–.38), a slow turn (.3–.7),
       side B tilts to the camera (.6–.86), lower (.8–.94), a small settle. Every stage overlaps the next on smootherstep, so nothing halts */
    const ss=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*k*(k*(k*6-15)+10)};
    const up=ss(0,.2,t)*(1-ss(.8,.94,t)),turn=ss(.3,.7,t),tilt=.3*up,R=3.36*PS,ang=turn*Math.PI+tilt;
    /* tilted toward the camera the whole time it's in the air, so each label reads. The record turns about its middle, so its edge swings
       down by up to its radius: a soft max keeps the middle above that edge, and the height rises and falls in one smooth arc */
    const smax=(a,b,k=5)=>Math.log(Math.exp(k*a)+Math.exp(k*b))/k;
    fk=up;recGroup.position.y=.333+up*smax(1.9+R*Math.sin(.3),R*Math.abs(Math.sin(ang))+.3)+up*.03*Math.sin(t*Math.PI*5)
      +(t>.94&&t<.985?.03*Math.sin((t-.94)/.045*Math.PI):0);
    recGroup.rotation.x=flipDir*turn*Math.PI+tilt;recGroup.rotation.z=up*.05*flipDir*Math.sin(t*Math.PI*2);
    if(t>=.3&&!recGroup.userData.turned){recGroup.userData.turned=true;snd('grab',PC,.3)}
    if(t>=.94&&!recGroup.userData.landed){recGroup.userData.landed=true;snd('bottom',PC,1);haptic(18,.7)}
    if(t>=1){fk=0;flipT=-1;recCast(false);recGroup.rotation.set(0,0,0);recGroup.position.y=.333;recGroup.userData.landed=false;recGroup.userData.turned=false;const r=flipRes;flipRes=null;r?.()}
  }
  // tonearm
  const wob=(1-lift)*sp*.16*Math.sin(recAngle*deg);
  armYaw.rotation.y=-(armPhi+wob)*deg;
  /* p158: a clearer lift over the record (.056, was .043); at the rest it stays at .043 so the tube still lies in the cradle */
  const awayRest=Math.max(0,Math.min(1,(Math.abs(armPhi-REST)-1)/6));
  armPitch.rotation.z=lift*(.043+.013*awayRest)+(1-lift)*sp*.0008*Math.sin(recAngle*deg*2);
  /* p158: needle-state marker follows the stylus */
  {armYaw.updateMatrixWorld(true);tip.getWorldPosition(tipW);recGroup.getWorldPosition(rcW);
   const over=flipT<0&&Math.hypot(tipW.x-rcW.x,tipW.z-rcW.z)<3.28*PS;needleMk.visible=over;needleLine.visible=false;
   if(over){const sy=rcW.y+.0125,dn=Math.max(0,Math.min(1,1-lift)),gap=Math.max(0,tipW.y-sy);
     mkMat.uniforms.c.value.copy(playedMat.uniforms.c.value);mkMat.uniforms.down.value=dn;
     mkMat.uniforms.pulse.value=sp>.5?.5+.5*Math.sin(performance.now()/1000*Math.PI*1.2):0;
     needleMk.position.set(tipW.x,sy,tipW.z);
     if(gap>.02&&dn<.95){needleLine.visible=true;needleLine.scale.y=gap;needleLine.position.set(tipW.x,sy+gap/2,tipW.z);needleLine.material.color.copy(playedMat.uniforms.c.value);needleLine.material.opacity=(1-dn)*.55}}}
  cwRing.rotation.x=(cwG||0)*Math.PI*.5;
  // arm-rest clip swings shut when the arm is parked
  const parked=lift>.9&&Math.abs(armPhi-REST)<1.5;clipA+=((parked?1:0)-clipA)*Math.min(1,dt*6);clip.rotation.x=(1-clipA)*-1.2;
  // cue lever follows the lift, with a little spring
  cueA+=((-.5+lift*1.0)-cueA)*Math.min(1,dt*14);cueArm.rotation.x=cueA;
  // controls
  for(const n in keys)stepKey(n,keys[n],dt);
  stepDial(S.as,dt,{p:asP});asKnob.rotation.y=-(-135+S.as.a*S.as.step*90)*deg;
  stepDial(S.cw,dt,{p:PV});
  stepDial(S.speed,dt,{p:spP});spKnob.rotation.y=-(-40+S.speed.a*40)*deg;
  own(leds.t8).emissiveIntensity=tempoR===8?2:0;own(leds.t16).emissiveIntensity=tempoR===16?2:0;
  stepSlider(S.sl,dt);const sz=slBot.z+(slTop.z-slBot.z)*S.sl.p;slCap.position.set(slTop.x,0,sz);slAo.position.set(slTop.x,.003,sz);
  if(adapterPop>0){adapterPop=Math.max(0,adapterPop-dt*3.2);puck.position.y=.05+Math.sin(adapterPop*Math.PI)*.12;puckHub.position.y=puck.position.y+.01}
  // keep the flip prompt over the record
  /* p150: the Flip button sits in the middle of the turntable (the deck's top plate, not the label). Measured against the element it's
     actually positioned in, and in that element's own (unscaled) pixels, so the lyrics-mode deck scale and the canvas offset can't move it */
  if(flipBtn&&!flipBtn.hidden){const p=toScreen(new THREE.Vector3(0,0,0)),op=flipBtn.offsetParent||wrap,r=op.getBoundingClientRect(),
    kx=op.offsetWidth?r.width/op.offsetWidth:1,ky=op.offsetHeight?r.height/op.offsetHeight:1;
    flipBtn.style.left=((p.x-r.left)/kx).toFixed(1)+'px';flipBtn.style.top=((p.y-r.top)/ky).toFixed(1)+'px'}
  const sig=sigOf(),spun=!(Math.abs(platter.rotation.y-lastRot)<1e-5),moved=differs(sig,lastSig,1e-5);
  syncPlate();
  if(!(moved||spun||dirty||now-lastDraw>2000))return;
  // the platter and record are round, so spinning them never changes the shadow map; the arm's tiny warp sway is ignored too
  if(dirty||differs(sig,shadowSig,.004)){renderer.shadowMap.needsUpdate=true;shadowSig=sig}
  lastSig=sig;lastRot=platter.rotation.y;dirty=false;lastDraw=now;window.D3&&D3.stats.renders++;
  renderer.render(scene,cam);
}
requestAnimationFrame(frame);
}
