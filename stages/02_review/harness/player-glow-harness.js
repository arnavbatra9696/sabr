/* Player + glow test harness for the browser pane (stages/02_review). Paste into javascript_tool after a reload:
     eval(await fetch('/__harness')...) is not available, so read this file and send its text, or keep it in sessionStorage:
     sessionStorage.setItem('__h', <this file's text>); eval(sessionStorage.getItem('__h'))
   It shows the player with a fake album, adds fake lyric lines, and defines runCase(mode,cover) -> worst contrast per element
   at peak pulse. Covers: blue, warm, white, green. */
document.querySelectorAll('body>*').forEach(x=>{if(x.id&&x.id!=='player'&&x.tagName!=='SCRIPT'&&x.id!=='toaster')x.hidden=true});
$('#player').hidden=false;document.body.classList.add('focus');document.body.dataset.view='player';
const mk=cols=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');cols.forEach((k,i)=>{x.fillStyle=k;x.fillRect((i%2)*32,(i>>1)*32,32,32)});return c.toDataURL()};
window.__covers={blue:mk(['#2a6cf0','#1e4bd0','#3a7cf0','#204090']),warm:mk(['#ff9a2e','#ff5a1f','#ffc94d','#e8320c']),white:mk(['#ffffff','#f4f4f4','#fafafa','#eeeeee']),green:mk(['#3aa060','#2b7a48','#90c070','#1d5030'])};
album={cover:__covers.blue,name:'t'};mounted=true;st={pos:0,paused:false,ts:Date.now()};pendingFlip=false;tracks=[];
$('#pBar .fHi b').textContent='Album Title Here';$('#pBar .fHi span').textContent='Artist Name · 2024';$('#pBar #fProg b').textContent='Track 3 of 10';
const mkp=(id,l,t,w,h)=>{const d=document.createElement('div');d.id=id;d.style.cssText='position:fixed;pointer-events:none;color:#efe8da;opacity:.95;left:'+l+'px;top:'+t+'px;width:'+w+'px;height:'+h+'px;z-index:50';document.body.appendChild(d)};
mkp('pLyr1',412,560,200,24);mkp('pLyr2',412,600,200,24);
window.wait=ms=>new Promise(r=>setTimeout(r,ms));
const lin=c=>{c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)};
window.LL=(r,g,b)=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b);window.CR=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
window.BG=getComputedStyle(document.body).getPropertyValue('--bg').trim().match(/^#(..)(..)(..)$/).slice(1).map(x=>parseInt(x,16));
window.TG=[['clock','#fInfo .fClock'],['album title','#pBar .fHi b'],['artist (muted)','#pBar .fHi span'],['lyrics','#pLyr1'],['lyrics lower','#pLyr2'],['Shelf','#eject'],['Lyrics btn','#lyrBtn'],['Settings','#setBtn'],['Drop needle','#needleBtn'],['track count','#pBar #fProg b']];
window.c2=document.createElement('canvas');window.x2=c2.getContext('2d',{willReadFrequently:true});
/* samples the GL canvas in the frame right after a draw (no preserveDrawingBuffer), composites pill fill and an estimated
   text halo (alpha .5 of the page colour), and returns the worst contrast per element */
window.sampleOnce=()=>new Promise(res=>{requestAnimationFrame(()=>{orb.S.x=1.1;orb.S.v=0;orb.S.T=1.1;orb.ring(1);requestAnimationFrame(()=>{
  const am=$('#ambient'),cv=orb.cv;c2.width=cv.width;c2.height=cv.height;x2.drawImage(cv,0,0);const op=parseFloat(getComputedStyle(am).opacity),cb=cv.getBoundingClientRect(),out={};
  const rgba=v=>{const k=document.createElement('canvas').getContext('2d',{willReadFrequently:true});k.fillStyle=v;k.fillRect(0,0,1,1);return [...k.getImageData(0,0,1,1).data]};
  for(const[n,s]of TG){const e=document.querySelector(s);if(!e)continue;const r=e.getBoundingClientRect();if(!r.width)continue;const cs=getComputedStyle(e);
    const tc=rgba(cs.color).slice(0,3),eo=parseFloat(cs.opacity),pb=rgba(cs.backgroundColor),pa=pb[3]/255,halo=cs.textShadow!=='none'?.5:0;let m=99;
    for(let i=0;i<=4;i++)for(let j=0;j<=2;j++){const u=(r.left+r.width*i/4-cb.left)/cb.width,v=(r.top+r.height*j/2-cb.top)/cb.height;if(u<0||u>1||v<0||v>1)continue;
      const d=x2.getImageData(Math.min(cv.width-1,Math.floor(u*cv.width)),Math.min(cv.height-1,Math.floor(v*cv.height)),1,1).data,a=d[3]/255;
      let back=[0,1,2].map(k=>d[k]*a*op+BG[k]*(1-a*op));back=back.map((b,k)=>pb[k]*pa+b*(1-pa));back=back.map((b,k)=>BG[k]*halo+b*(1-halo));
      const text=[0,1,2].map(k=>tc[k]*eo+back[k]*(1-eo));m=Math.min(m,CR(LL(...text),LL(...back)))}
    out[n]=+m.toFixed(2)}
  res(out)})})});
/* first call after a reload reads ~1.0 (fade-in): run one throwaway case first */
window.runCase=async(mode,cover,samples=3)=>{album={cover:__covers[cover],name:'t'};accentFrom(__covers[cover]);orb.setMode(mode);$('#ambient').classList.add('live');await wait(2000);const w={};
  for(let k=0;k<samples;k++){const o=await sampleOnce();for(const n in o)if(!w[n]||o[n]<w[n])w[n]=o[n];await wait(150)}return w};
window.worst=async(mode,covers=['green','warm','blue','white'])=>{await runCase(mode,covers[0],1);const R={};for(const c of covers){const o=await runCase(mode,c,5);R[c]=Object.entries(o).sort((a,b)=>a[1]-b[1]).slice(0,4).map(e=>e.join(' ')).join(', ')}return R};
/* beat-sync test: a 120 BPM loop (kick 1 and 3, snare 2 and 4, hats), optionally starting on the snare and with the snare as
   loud as the kick. Returns the tempo, lock and each strike's phase in the 2 s bar after 6 s; kicks are at 0 and 1.0 */
window.__T={};
window.runLoop=async(snareOff,snareGain,secs=16)=>{const bpm=120,bar=4*60/bpm,sr=48000;
const build=ctx=>{const len=Math.round(bar*sr),buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0);
 const add=(t,f)=>{const i0=Math.round(t*sr);for(let i=0;i<sr*.3&&i0+i<len;i++)d[i0+i]+=f(i/sr)};
 for(let b=0;b<4;b++){const t=b*60/bpm;
   if(b%2===0)add(t,x=>Math.sin(2*Math.PI*(50+90*Math.exp(-x*30))*x)*Math.exp(-x*9)*.9);
   else add(t,x=>(Math.random()*2-1)*Math.exp(-x*18)*snareGain+Math.sin(2*Math.PI*190*x)*Math.exp(-x*20)*snareGain*.5);
   for(const o of [0,.25])add(t+o*60/bpm*2,x=>(Math.random()*2-1)*Math.exp(-x*60)*.08)}
 const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.start(ctx.currentTime+.2,snareOff?60/bpm:0);__T.t0=performance.now()+200-(snareOff?500:0);return src};
await orb._test(build);const strikes=[];let prevT=0;const iv=setInterval(()=>{const T=orb.S.T;if(T>prevT+.05)strikes.push(performance.now());prevT=T},5);
await wait(secs*1000);const bpmNow=Math.round(60/orb.det.period(performance.now())),lk=orb.det.locked;clearInterval(iv);orb.stop();
const ph=strikes.filter(t=>t-__T.t0>6000).map(t=>+(((t-__T.t0)/1000)%bar).toFixed(2));return JSON.stringify({bpm:bpmNow,locked:lk,phases:ph})};
