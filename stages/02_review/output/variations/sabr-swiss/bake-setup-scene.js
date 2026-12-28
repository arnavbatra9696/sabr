/* runs inside deck3d.js (see bake-setup.js), so the deck's own parts are in reach */
const LUT=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),
  enc=v=>255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055),V=a=>new THREE.Vector3(...a);
let ready2=false;
function prep(){if(ready2)return;ready2=true;window.HOLD=true;setPlate(false);for(const c of CTL)if(c.shown){c.shown=false;c.meshes.forEach(o=>o.material=o.userData.mat)}
  scene.children.filter(o=>o!==deck&&!o.isLight&&!o.isLightTarget&&o.type!=='Object3D').forEach(o=>o.visible=false);
  renderer.setPixelRatio(1);scene.fog=new THREE.FogExp2(0x050505,.08);dress();if(!window.CLEAN)dust()}
/* dust: on the vinyl, where the light catches it, and a few motes in the air that the lens turns into soft discs */
function dust(){let q=7;const rn=()=>(q=q*16807%2147483647)/2147483647,g=new THREE.IcosahedronGeometry(1,1),put=(par,n,f,mat)=>{const m=new THREE.InstancedMesh(g,mat,n),o=new THREE.Object3D();for(let i=0;i<n;i++){f(o);o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.frustumCulled=false;par.add(m)};
  put(recSpin,420,o=>{const a=rn()*7,d=1.25+rn()*2;o.position.set(Math.cos(a)*d,.013,Math.sin(a)*d);o.scale.set(.002+rn()*.0035,.0015,.002+rn()*.004)},new THREE.MeshStandardMaterial({color:0x8d8a84,roughness:1}));
  put(deck,520,o=>{o.position.set(-4.7+rn()*9.4,.004,-3.6+rn()*7.2);o.scale.set(.002+rn()*.003,.0015,.002+rn()*.003)},new THREE.MeshStandardMaterial({color:0x77746e,roughness:1}));
  put(scene,55,o=>{o.position.set(-6+rn()*12,.7+rn()*2.6,-4+rn()*9.5);const z=.0025+rn()*.0035;o.scale.set(z,z,z)},new THREE.MeshBasicMaterial({color:0xb9b5ad}))}
/* the record in these pictures is SABR's own: orange label, the wordmark, a few bands between the tracks */
function dress(){hs.traverse(o=>{const c=o.material?.color;if(c&&c.r>.25&&c.g<c.r*.3){const m=o.material=o.material.clone();m.color.set('#ff3a10');m.roughness=.75;m.envMapIntensity=.12;if('clearcoat' in m)m.clearcoat=0;if('transmission' in m)m.transmission=0;if('specularIntensity' in m)m.specularIntensity=.2;m.emissive?.set('#ff3a10');m.emissiveIntensity=.22}});const R=(R_IN-13)/100,N=2048,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');
  x.fillStyle='#ff4a1c';x.fillRect(0,0,N,N);x.translate(N/2,N/2);x.strokeStyle='rgba(20,4,0,.5)';x.lineWidth=5;for(const r of [.93,.36]){x.beginPath();x.arc(0,0,r*N/2,0,7);x.stroke()}
  x.fillStyle='#0a0a0a';x.save();x.translate(-1350*.43,-672);x.scale(.86,.86);x.fill(new Path2D(WORD.join('')),'evenodd');x.restore();
  x.textAlign='center';x.font='600 92px "Space Grotesk"';x.fillText('Take your time',0,585);x.fillText('33⅓',-640,30);x.fillText('Side A',620,30);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;
  const m=new THREE.Mesh(new THREE.RingGeometry(.075,R,256),new THREE.MeshPhysicalMaterial({map:t,roughness:.62,envMapIntensity:.55,...(window.CLEAN?{roughness:.95,envMapIntensity:.2,specularIntensity:.08}:{})}));m.rotation.x=-Math.PI/2;m.position.y=.0135;m.receiveShadow=true;recSpin.add(m);
  for(const r of [1.52,1.86,2.24,2.58,2.93]){const g=new THREE.Mesh(new THREE.RingGeometry(r-.016,r+.016,512),new THREE.MeshPhysicalMaterial({color:0x040404,roughness:.35,clearcoat:.6,envMapIntensity:.7}));g.rotation.x=-Math.PI/2;g.position.y=.0125;g.receiveShadow=true;recSpin.add(g)}}
/* four stops, one per step, and the arcs between them. u runs 0..3. Framed on the thirds of what the panel shows (about .93 wide to 1 high):
   1 the start lamp, lower left third, clear space above for the headline. 2 the spindle, upper right third, bands sweeping to it.
   3 the arm leads in from the left to its pivot, right third. 4 the stylus, left third, the platter's rim running past it on the diagonal */
const STOPS=window.STOPS||[
  {pos:[-5.7,1.15,5.7],look:[-2.36,.3,1.42],fov:36,focus:[-3.6,.2,2.7],exp:1.3,fog:.085,ap:.085,rec:-150,phi:88.7,lift:1,lamp:1,vol:.75,k:[-7,7,-3],key:2.1,env:.32},
  {pos:[-3.4,2.05,4.6],look:[-1.72,.33,.98],fov:38,focus:[-.9,.34,.2],exp:1.3,fog:.075,ap:.075,rec:30,phi:88.7,lift:1,lamp:1,vol:.75,k:[-6,8,3],key:2.2,env:.3},
  {pos:[6.2,2.0,1.6],look:[2.6,.55,-1.68],fov:30,focus:[2.9,.6,-1.7],exp:1.4,fog:.095,ap:.105,rec:170,phi:96,lift:1,lamp:1,vol:.75,k:[-6,8,-5],key:2.2,env:.33},
  {pos:[.1,.95,4.6],look:[1.36,.4,2.35],fov:28,focus:[1.083,.36,2.449],exp:1.8,fog:.1,ap:.08,rec:330,phi:111.5,lift:0,lamp:1,vol:.75,k:[-6,8,-1],key:2.1,env:.32}];
const VIA=window.VIA||[[-5.3,2.9,5.6],[2.4,3.6,5.6],[5.0,1.3,5.6]];
const mix=(a,b,t)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*t):a+(b-a)*t;
window.FLIGHT=u=>{u=Math.max(0,Math.min(STOPS.length-1,u));const i=Math.min(STOPS.length-2,Math.floor(u)),x=u-i,e=x*x*x*(x*(x*6-15)+10),A=STOPS[i],B=STOPS[i+1],o={fill:.2};
  for(const k in A)o[k]=mix(A[k],B[k],e);o.pos=mix(mix(A.pos,VIA[i],e),mix(VIA[i],B.pos,e),e);
  if(A.lift>B.lift){const l=Math.max(0,Math.min(1,(x-.72)/.26));o.lift=1-l*l*(3-2*l);const y=Math.max(0,Math.min(1,x/.72));o.phi=mix(A.phi,B.phi,y*y*(3-2*y))}return o};
/* s: {pos,look,fov,focus,ap,rec,phi,lift,exp,env,key,fill,k:[x,y,z],lamp} */
function pose(s,jx,jy){
  platter.rotation.y=recSpin.rotation.y=-s.rec*deg;recGroup.position.y=.333;armYaw.rotation.y=-s.phi*deg;armPitch.rotation.z=s.lift*.056;cueArm.rotation.x=-.5+s.lift;
  clip.rotation.x=-1.2;played.visible=needleMk.visible=needleLine.visible=false;
  spKnob.rotation.y=40*deg;asKnob.rotation.y=-45*deg;lens.material.emissiveIntensity=1.15*s.lamp;strobeU.value=.85*s.lamp;strobeG.value=7;strobeR.value=.45;spill.material.opacity=strobeU.value*.5;lamp.getWorldPosition(lampW.value);
  leds.s33.material.emissiveIntensity=1.3*s.lamp;leds.t8.material.emissiveIntensity=2*s.lamp;leds.t16.material.emissiveIntensity=0;
  slCap.position.set(slTop.x,0,slBot.z+(slTop.z-slBot.z)*s.vol);slAo.position.set(slTop.x,.003,slCap.position.z);
  scene.fog.density=s.fog;renderer.toneMappingExposure=s.exp;scene.environmentIntensity=s.env*ENVK;key.intensity=s.key;fill.intensity=s.fill;key.position.set(...s.k);
  const p=V(s.pos),l=V(s.look),d=l.clone().sub(p).normalize(),r=d.clone().cross(new THREE.Vector3(0,1,0)).normalize(),u=r.clone().cross(d),f=p.clone().addScaledVector(d,V(s.focus).sub(p).dot(d));
  cam.position.copy(p).addScaledVector(r,jx*s.ap).addScaledVector(u,jy*s.ap);cam.fov=s.fov;cam.near=.05;cam.far=60;cam.updateProjectionMatrix();cam.up.set(0,1,0);cam.lookAt(f)}
/* the same sum, kept on the graphics card: for films, where the processor would take an hour */
let GS=null;function gpuSum(w,h){if(!GS||GS.w!==w||GS.h!==h){const tex=new THREE.FramebufferTexture(w,h),rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false}),qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:{value:tex}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);gl_FragColor=vec4(mix(c.rgb/12.92,pow((c.rgb+.055)/1.055,vec3(2.4)),step(.04045,c.rgb)),c.a);}',blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,depthTest:false,depthWrite:false,toneMapped:false}));q.frustumCulled=false;qs.add(q);
    GS={w,h,buf:new Float32Array(w*h*4),add(i){renderer.copyFramebufferToTexture(tex);const ac=renderer.autoClear,cc=renderer.getClearColor(new THREE.Color()),ca=renderer.getClearAlpha();renderer.setRenderTarget(rt);if(!i){renderer.setClearColor(0,0);renderer.clear();renderer.setClearColor(cc,ca)}renderer.autoClear=false;renderer.render(qs,qc);renderer.setRenderTarget(null);renderer.autoClear=ac},read(){renderer.readRenderTargetPixels(rt,0,0,w,h,GS.buf);return GS.buf}}}return GS}
window.DEVELOP=async(at,w,h,n)=>{prep();setPlate(false); /* the app puts its flat picture back once that has loaded */
  renderer.setSize(w,h,false);cam.aspect=w/h;const g=renderer.getContext(),px=new Uint8Array(w*h*4);let sum=new Float32Array(w*h*3),al=new Float32Array(w*h);const gpu=window.GPUSUM&&gpuSum(w,h);
  for(let i=0;i<n;i++){const a=i*2.39996,rr=Math.sqrt((i+.5)/n);pose(at((i+.5)/n-.5),Math.cos(a)*rr,Math.sin(a)*rr);
    const sh=at(0).sh||[0,0];cam.setViewOffset(w,h,((i*.7549)%1)-.5-sh[0]*w,((i*.5698)%1)-.5-sh[1]*h,w,h);if(i%6===0)renderer.shadowMap.needsUpdate=true;renderer.render(scene,cam);cam.clearViewOffset();if(gpu){gpu.add(i);continue}
    g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);for(let k=0,j=0,m=0;m<al.length;k+=4,j+=3,m++){sum[j]+=LUT[px[k]];sum[j+1]+=LUT[px[k+1]];sum[j+2]+=LUT[px[k+2]];al[m]+=px[k+3]}}
  if(gpu){const q=gpu.read();for(let k=0,j=0,m=0;m<al.length;k+=4,j+=3,m++){sum[j]=q[k];sum[j+1]=q[k+1];sum[j+2]=q[k+2];al[m]=q[k+3]*255}}
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h),o=im.data;
  for(let y=0;y<h;y++)for(let q=0;q<w;q++){const m=(h-1-y)*w+q,t=(y*w+q)*4,A=al[m]/n,un=A?255/A:0;const R=sum[m*3]/n*un,G=sum[m*3+1]/n*un,B=sum[m*3+2]/n*un,L0=.3*R+.59*G+.11*B,L=Math.min(1,1.36*L0**1.24),mx=Math.max(R,G,B)||1,sat=(R-Math.max(G,B)*.62-B*.38)/mx,w0=Math.max(0,Math.min(1,(sat-.42)/.3)),kq=w0*w0*(3-2*w0),v=Math.min(1,1.08*R**.72);
    /* SABR's colours: neutral everywhere, and whatever is truly red becomes the one vermilion */
    const g=[v,v*.066+L*.03,v*.0116+L*.01];for(let z=0;z<3;z++)o[t+z]=enc(Math.min(1,L+(g[z]-L)*kq))+Math.random();o[t+3]=A}
  x.putImageData(im,0,0);
  /* a little glow round the brightest metal, and the corners fall away */
  const q=8,sw=w/q|0,sh=h/q|0,gl=document.createElement('canvas');gl.width=sw;gl.height=sh;const gx=gl.getContext('2d'),gi=gx.createImageData(sw,sh);
  for(let y=0;y<sh;y++)for(let z=0;z<sw;z++){const t=(y*q*w+z*q)*4,k=(y*sw+z)*4,L=(.3*o[t]+.59*o[t+1]+.11*o[t+2])/255;const top=Math.max(o[t],L*255)/255;gi.data[k]=o[t];gi.data[k+1]=o[t+1];gi.data[k+2]=o[t+2];gi.data[k+3]=255*Math.min(1,Math.max(0,top-.5)*1.7)*o[t+3]/255}
  gx.putImageData(gi,0,0);x.globalCompositeOperation='lighter';const GL=at(0).glow??1;for(const [b,a] of [[.009,.2*GL],[.034,.24*GL]]){x.filter='blur('+(w*b)+'px)';x.globalAlpha=a;x.drawImage(gl,0,0,w,h)}x.filter='none';x.globalAlpha=1;x.globalCompositeOperation='source-atop';
  const VG=at(0).vig??1,vg=x.createRadialGradient(w*.5,h*.52,h*.3,w*.5,h*.52,h*.82);vg.addColorStop(0,'rgba(6,6,6,0)');vg.addColorStop(.55,'rgba(6,6,6,'+.2*VG+')');vg.addColorStop(1,'rgba(6,6,6,'+.72*VG+')');x.fillStyle=vg;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over';return c};
window.GPU=()=>{const g=renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'};
window.SPOTS=()=>{const o={};for(const [k,v] of Object.entries({PC,PV,spP,lampP,asP,slTop,slBot,...Object.fromEntries(Object.entries(keys).map(([n,k])=>[n,k.cap.getWorldPosition(new THREE.Vector3())]))}))o[k]=[v.x,v.y,v.z].map(n=>+n.toFixed(2));armYaw.rotation.y=-phiAt(.03)*deg;armPitch.rotation.z=0;deck.updateMatrixWorld(true);o.tip=tip.getWorldPosition(new THREE.Vector3()).toArray().map(n=>+n.toFixed(3));o.phi=[phiAt(0),phiAt(.03),phiAt(1),REST];o.deckX=deck.position.x;return o};
window.STOPSREF=STOPS;window.VIAREF=VIA;
/* per: frames between two stops */
window.BAKE=async({per=48,w=1000,h=900,n=32,q=.8}={})=>{const put=async(c,name,q)=>{const b=await new Promise(r=>c.toBlob(r,'image/webp',q));await fetch('/__bake/'+name,{method:'POST',body:b});return b.size};let size=0;const N=per*(STOPS.length-1);
  for(let i=0;i<=N;i++){size+=await put(await DEVELOP(t=>FLIGHT((i+(i%per?t*.6:0))/per),w,h,n),String(i).padStart(3,'0')+'.webp',q);window.BAKED=i}
  for(let i=0;i<STOPS.length;i++)size+=await put(await DEVELOP(()=>FLIGHT(i),w*2,h*2,96),'stop'+(i+1)+'.webp',.86);
  await fetch('/__bake/flight.json',{method:'POST',body:JSON.stringify({per,frames:N+1,w,h})});window.BAKED='done '+size;return size};
