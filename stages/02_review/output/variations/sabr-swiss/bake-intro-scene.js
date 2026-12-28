/* the film between the splash and the hero: one camera move over the deck that never stops, and ends on the hero's own picture.
   Runs after bake-setup-scene.js, in the same deck. T is in seconds. Every value is a smooth curve through its keys, so speed never jumps */
{const FILM=window.FILM={len:3,fps:60,lamp:.12,needle:1.5},DEG200=200;
/* a cubic through every key whose speed and bend are both continuous, arriving at rest */
function curve(ts,vs){const n=ts.length,h=[],a=[],m=Array(n).fill(0),c=[],d=[];for(let i=0;i<n-1;i++)h[i]=ts[i+1]-ts[i];
  const lo=Array(n).fill(0),di=Array(n).fill(1),up=Array(n).fill(0),r=Array(n).fill(0);for(let i=1;i<n-1;i++){lo[i]=h[i-1];di[i]=2*(h[i-1]+h[i]);up[i]=h[i];r[i]=6*((vs[i+1]-vs[i])/h[i]-(vs[i]-vs[i-1])/h[i-1])}
  lo[n-1]=h[n-2];di[n-1]=2*h[n-2];r[n-1]=6*(0-(vs[n-1]-vs[n-2])/h[n-2]);
  for(let i=0;i<n;i++){const w=di[i]-(i?lo[i]*c[i-1]:0);c[i]=up[i]/w;d[i]=(r[i]-(i?lo[i]*d[i-1]:0))/w}for(let i=n-1;i>=0;i--)m[i]=d[i]-(i<n-1?c[i]*m[i+1]:0);
  return t=>{t=Math.max(ts[0],Math.min(ts[n-1],t));let i=0;while(i<n-2&&t>ts[i+1])i++;const A=ts[i+1]-t,B=t-ts[i],H=h[i];return m[i]*A**3/(6*H)+m[i+1]*B**3/(6*H)+(vs[i]/H-m[i]*H/6)*A+(vs[i+1]/H-m[i+1]*H/6)*B}}
/* the same, but never past its keys: for light, lens and fog */
function hold(ts,vs){const n=ts.length,s=[],g=[];for(let i=0;i<n-1;i++)s[i]=(vs[i+1]-vs[i])/(ts[i+1]-ts[i]);g[0]=s[0];g[n-1]=0;for(let i=1;i<n-1;i++)g[i]=s[i-1]*s[i]<=0?0:2*s[i-1]*s[i]/(s[i-1]+s[i]);
  return t=>{t=Math.max(ts[0],Math.min(ts[n-1],t));let i=0;while(i<n-2&&t>ts[i+1])i++;const H=ts[i+1]-ts[i],x=(t-ts[i])/H,y=x*x*(3-2*x);return vs[i]+(vs[i+1]-vs[i])*y+H*(x*(1-x)**2*g[i]-x*x*(1-x)*g[i+1])}}
const S1=STOPS[0],S2=STOPS[1],S3=STOPS[2],S4=STOPS[3];
/* one quick build, not four stops: low by the lamp, along the turning rim past the label and the needle gathering speed, then up and back to land */
const KEYS=window.KEYS||[
  {t:0,...S1,pos:[-5.25,.92,4.95],look:[-2.5,.3,1.5],fov:31,ap:.015,fog:.055,vig:.35},
  {t:.75,...S1,pos:[-3.9,1.2,5.35],look:[-1.1,.33,1.0],focus:[-1.4,.33,2.6],fov:36,ap:.012,fog:.05,vig:.35},
  {t:1.3,...S2,pos:[-1.2,1.7,6.0],look:[.5,.35,.8],focus:[.6,.35,1.6],fov:35,ap:.01,fog:.04,vig:.3,k:[-6,8,2]},
  {t:1.75,...S4,pos:[1.2,3.0,7.4],look:[.75,.2,.7],focus:[1.08,.36,2.2],fov:33,exp:1.4,fog:.022,ap:.006,k:[-6,9,2],vig:.2,sh:.1},
  {t:3,pos:[0,12.35,12.6],look:[0,-1.05,.22],focus:[0,.3,0],fov:31.5,exp:1.62,fog:0,ap:0,k:[-5,11,6],key:2.15,env:.66,fill:.22,vig:0,sh:1}];
const kt=KEYS.map(k=>k.t),col=(n,f,i)=>f(kt,KEYS.map(k=>{const v=k[n]??{vig:1,fill:.2,sh:0}[n];return i==null?v:v[i]})),c3=(n,f)=>[0,1,2].map(i=>col(n,f,i)),
  P=c3('pos',curve),L=c3('look',curve),F=c3('focus',curve),K3=c3('k',hold),C={};for(const n of ['fov','exp','fog','ap','key','env','fill','vig','sh'])C[n]=col(n,hold);
const sm=(a,b,t)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)};
window.INTRO=t=>{const o={pos:P.map(f=>f(t)),look:L.map(f=>f(t)),focus:F.map(f=>f(t)),k:K3.map(f=>f(t))};for(const n in C)o[n]=C[n](t);o.glow=.35;
  /* a lens shift, down and to the right, to where the hero has its deck in a 16:9 window: intro.js then has only the window's own shape to make up */
  o.sh=[.21*o.sh,.4*o.sh];
  /* the platter takes .8 s to reach 33 1/3, then holds it */
  const s=Math.max(0,t-FILM.lamp),u=.8;o.rec=-150+DEG200*(s<u?s*s/(2*u):s-u/2);o.lamp=sm(FILM.lamp,FILM.lamp+.12,t);o.vol=.75;
  o.phi=88.7+(111.5-88.7)*sm(.2,1.25,t);o.lift=1-sm(FILM.needle-.4,FILM.needle,t);return o};
/* H.264 in an MP4, written here so nothing has to be installed */
function mp4(ch,avcC,w,h,fps){const te=new TextEncoder(),u32=n=>[n>>>24&255,n>>>16&255,n>>>8&255,n&255],u16=n=>[n>>8&255,n&255],z=n=>Array(n).fill(0),box=(t,...p)=>{const b=p.map(x=>x instanceof Uint8Array?x:Uint8Array.from(x)),l=8+b.reduce((a,x)=>a+x.length,0),o=new Uint8Array(l);o.set(u32(l));o.set(te.encode(t),4);let i=8;for(const x of b){o.set(x,i);i+=x.length}return o};
  const n=ch.length,ts=fps*256,mat=[...u32(65536),...z(12),...u32(65536),...z(12),...u32(0x40000000)],keys=ch.map((c,i)=>c.key?i+1:0).filter(Boolean),ftyp=box('ftyp',te.encode('isom'),u32(512),te.encode('isomiso2avc1mp41'));
  const moov=off=>box('moov',box('mvhd',z(12),u32(ts),u32(n*256),u32(65536),[1,0],z(10),mat,z(24),u32(2)),box('trak',box('tkhd',[0,0,0,3],z(8),u32(1),z(4),u32(n*256),z(16),mat,u32(w<<16),u32(h<<16)),
    box('mdia',box('mdhd',z(12),u32(ts),u32(n*256),[0x55,0xc4,0,0]),box('hdlr',z(8),te.encode('vide'),z(12),te.encode('SABR\0')),box('minf',box('vmhd',[0,0,0,1],z(8)),box('dinf',box('dref',z(4),u32(1),box('url ',[0,0,0,1]))),
    box('stbl',box('stsd',z(4),u32(1),box('avc1',z(6),u16(1),z(16),u16(w),u16(h),u32(0x480000),u32(0x480000),z(4),u16(1),z(32),[0,24,255,255],box('avcC',avcC),box('colr',te.encode('nclx'),u16(1),u16(1),u16(1),[0]))),
      box('stts',z(4),u32(1),u32(n),u32(256)),box('stss',z(4),u32(keys.length),keys.flatMap(u32)),box('stsc',z(4),u32(1),u32(1),u32(n),u32(1)),box('stsz',z(8),u32(n),ch.flatMap(c=>u32(c.d.length))),box('stco',z(4),u32(1),u32(off)))))));
  const m=moov(0).length;return new Blob([ftyp,moov(ftyp.length+m+8),box('mdat',...ch.map(c=>c.d))],{type:'video/mp4'})}
/* a key frame every 10: with only one, the encoder leaves specks behind where an edge has passed over the empty background */
window.BAKEFILM=async({w=2560,h=1440,n=48,rate=18e6,small=[1920,1080,9e6],bg={dark:'#0a0a0a',light:'#e4e4e1'}}={})=>{window.CLEAN=true; /* no dust: at this speed it only smears */
  const N=Math.round(FILM.len*FILM.fps)+1,E={};
  for(let i=0;i<3;i++){await DEVELOP(()=>INTRO(i),640,360,8);await new Promise(r=>setTimeout(r,300))} /* warm up first: started cold, beside the encoder, the scene comes out empty */
  /* two sizes: _hd for screens with more than 1920 real pixels across, the other for the rest */
  for(const m in bg)for(const [k,W,H,br,lv] of [['_hd',w,h,rate,'34'],['',...small,'2a']]){const e=E[m+k]={ch:[],bg:bg[m],w:W,h:H,c:Object.assign(document.createElement('canvas'),{width:W,height:H})};e.x=e.c.getContext('2d',{willReadFrequently:true,alpha:false}); /* kept off the graphics card: it runs out reading four of these back */e.x.imageSmoothingQuality='high';
    e.v=new VideoEncoder({output:(k,md)=>{if(md?.decoderConfig?.description)e.a=new Uint8Array(md.decoderConfig.description).slice();const d=new Uint8Array(k.byteLength);k.copyTo(d);e.ch.push({d,key:k.type==='key',t:k.timestamp})},error:x=>{window.FAIL=String(x)}});
    e.v.configure({codec:'avc1.6400'+lv,width:W,height:H,bitrate:br,bitrateMode:'variable',framerate:FILM.fps,latencyMode:'quality',avc:{format:'avc'}})}
  for(let i=0;i<N;i++){const c=await DEVELOP(t=>INTRO((i+t*.35)/FILM.fps),w,h,n);if(!(i%20)&&c.getContext('2d').getImageData(w*.5,h*.6,1,1).data[3]<200)throw Error('empty frame '+i);
    for(const m in E){const e=E[m];e.x.fillStyle=e.bg;e.x.fillRect(0,0,e.w,e.h);e.x.drawImage(c,0,0,e.w,e.h);const f=new VideoFrame(e.c,{timestamp:Math.round(i*1e6/FILM.fps),duration:Math.round(1e6/FILM.fps)});e.v.encode(f,{keyFrame:i%10===0});f.close();while(e.v.encodeQueueSize>1)await new Promise(r=>setTimeout(r,5))}window.BAKED=i;if(window.FAIL)throw Error(FAIL);await new Promise(r=>setTimeout(r))}
  const out={};for(const m in E){const e=E[m];await e.v.flush();if(e.ch.some((k,i)=>i&&k.t<=e.ch[i-1].t))throw Error('frames out of order');const b=mp4(e.ch,e.a,e.w,e.h,FILM.fps);out[m]=b.size;await fetch('/__bake/intro_'+m+'.mp4',{method:'POST',body:b})}
  return window.BAKED='done '+JSON.stringify(out)};
}
