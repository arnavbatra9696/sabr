/* The film between the splash and the hero (page.js puts this in the splash's own script, so it runs before anything else).
   One quick camera move, rendered by bake-intro-scene.js, that gathers speed and lands on the hero's own picture of the deck. The page fades in under
   the last frame with that deck already in place. Timings below match FILM in bake-intro-scene.js */
const sabrIntro=(V,DIR)=>{const LAMP=.12,NEEDLE=1.5,LAND=1.45,LEN=3,HAND=2.94,video=document.createElement('video');let url='',snd=null,over=false,load=null;
  video.muted=true;video.playsInline=true;video.disablePictureInPicture=true;V.insertBefore(video,V.querySelector('p'));
  /* no grain: stretched over a dense screen it reads as pixels (owner, 2026-12-28) */
  /* the sharp file is 7 MB. If after .7 s it wouldn't be here in another 1.4 s, the half-size one is fetched instead: the splash only waits about four seconds */
  const get=async hd=>{const c=load=new AbortController(),t0=performance.now();let got=0,n=0,tm=0;try{const r=await fetch(DIR+'intro_'+(document.documentElement.dataset.mode==='light'?'light':'dark')+(hd?'_hd':'')+'.mp4',{signal:c.signal,priority:'high'});if(!r.ok)throw 0;n=+r.headers.get('content-length')||7e6;
      if(hd)tm=setTimeout(()=>{if((n-got)*(performance.now()-t0)>1400*got)c.abort()},Math.max(0,700-(performance.now()-t0)));
      const p=[],d=r.body.getReader();for(;;){const {done,value}=await d.read();if(done)break;p.push(value);got+=value.length}return new Blob(p,{type:'video/mp4'})}catch(e){if(hd&&!over)return get(false);throw e}finally{clearTimeout(tm)}};
  const ready=get(Math.max(innerWidth,innerHeight*16/9)*devicePixelRatio>2000).then(b=>new Promise((ok,no)=>{video.oncanplaythrough=()=>ok(true);video.onerror=no;video.src=url=URL.createObjectURL(b);video.load()})).catch(()=>false);
  const mute=(()=>{try{return localStorage.getItem('sabr:sound')==='off'}catch(e){return true}})(),AC=(()=>{try{return mute?null:new AudioContext()}catch(e){return null}})(),made=mute?null:score(48000).catch(()=>null); /* made early: it takes a moment */
  /* where the hero shows its deck. The film's last frame already has it there for a 16:9 window (sh in bake-intro-scene.js), so this is only what other shapes need. The hero's picture is a touch smaller than the film's last frame: SX, SY and DY are that difference, measured */
  const SX=.9577,SY=.9764,DY=-.0086,HX=.21*16/9,HY=.4;
  function land(){const top=(window.sabrShadows||[])[0],h=top&&top.querySelector('.hero'),d=h&&h.querySelector('.deck');if(!d||!d.offsetWidth||document.body.dataset.view!=='home')return null;
    const H=h.getBoundingClientRect(),w=d.offsetWidth,t=w*.8,W=V.clientWidth,Q=V.clientHeight,k=Math.max(W/16,Q/9)*9; /* the film's height on screen */
    return 'translate('+(H.left+d.offsetLeft+w/2-W/2-HX*SX*t).toFixed(2)+'px,'+(H.top+d.offsetTop+t/2-Q/2+DY*t-HY*SY*t).toFixed(2)+'px) scale('+(SX*t/k).toFixed(5)+','+(SY*t/k).toFixed(5)+')'}
  /* plays it. Calls hand() once the deck has landed, or as soon after that as the page is up */
  function play(hand){let move=null;const t0=performance.now();
    /* the first frame gets a moment on screen before it moves, so putting it up never costs the film a frame */
    setTimeout(()=>{if(over)return;video.play().catch(()=>{});sound()},180);
    (function f(){if(over)return;const t=video.currentTime,w=performance.now()-t0,stuck=w>9000||t===0&&w>1600; /* can't play it here: straight to the page */
      if(!move&&t>=LAND){const to=land();if(to){move=video.animate([{transform:'none'},{transform:to}],{duration:Math.max(420,(HAND+.1-t)*1000),easing:'cubic-bezier(.45,0,.15,1)',fill:'forwards'});V.classList.add('landing')}}
      if(move&&t>=HAND&&(move.playState==='finished'||move.effect.getComputedTiming().progress>.985)||stuck){over=true;window.sabrLanded=move?{angle:()=>-150+200*(video.currentTime-LAMP-.4)}:null;return hand()}
      requestAnimationFrame(f)})()}
  /* sound: the switch, a chord that winds up to pitch as the platter does, air that rises with the camera, the needle, its crackle, and a ring on landing.
     Browsers allow it only once someone has clicked on SABR, so a first visit straight to the hero is silent */
  function sound(){try{if(!AC)return;const A=AC,go=b=>{if(!b||over||A.state!=='running'){A.close();return}const s=A.createBufferSource();s.buffer=b;const g=A.createGain();s.connect(g).connect(A.destination);s.start(0,Math.max(0,video.currentTime));snd={A,g};s.onended=()=>A.close()};
      const b=made||score(48000);Promise.race([A.resume(),new Promise(r=>setTimeout(r,120))]).then(()=>b).then(go).catch(()=>{})}catch(e){}}
  function score(sr){const O=new OfflineAudioContext(2,sr*4.6|0,sr),o=O.createGain();o.gain.value=.42;const lim=O.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=4;o.connect(lim).connect(O.destination);
    const N=O.createBuffer(1,sr*4.6|0,sr),n=N.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
    const env=(p,...k)=>{p.setValueAtTime(k[0][1],0);k.forEach(([t,v],i)=>i&&p.linearRampToValueAtTime(v,t))},gain=(...k)=>{const g=O.createGain();env(g.gain,...k);return g},
      filt=(type,q,...k)=>{const f=O.createBiquadFilter();f.type=type;f.Q.value=q;env(f.frequency,...k);return f},hiss=()=>{const s=O.createBufferSource();s.buffer=N;s.start();return s},pan=v=>{const p=O.createStereoPanner();p.pan.value=v;return p};
    /* a small hall for the chord and the ring */
    const ir=O.createBuffer(2,sr*1.8|0,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){l+=((Math.random()*2-1)-l)*.35;d[i]=l*(1-i/d.length)**3}}const hall=O.createConvolver();hall.buffer=ir;const wet=O.createGain();wet.gain.value=.55;hall.connect(wet).connect(o);
    /* the switch */
    const tap=(t,f,v,d=.05)=>{const s=O.createOscillator(),g=O.createGain();s.frequency.setValueAtTime(f*1.6,t);s.frequency.exponentialRampToValueAtTime(f,t+.02);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(g).connect(o);s.start(t);s.stop(t+d+.05)};
    tap(LAMP,170,.34);tap(LAMP+.012,900,.05,.02);
    /* the chord: E and B, the notes of the side-end chime, two octaves down, winding up with the platter */
    const lp=filt('lowpass',.4,[0,220],[1.2,520],[2.6,2600],[4.4,300]),cg=gain([0,0],[LAMP,0],[.95,.1],[2.55,.3],[2.8,.26],[4.5,0]);lp.connect(cg);cg.connect(o);cg.connect(hall);
    [[82.41,.5,0],[123.47,.36,-.25],[164.81,.32,.25],[246.94,.22,-.5],[329.63,.17,.5],[369.99,.09,0]].forEach(([f,v,p])=>[-3,3].forEach(c=>{const s=O.createOscillator(),g=O.createGain();s.type='triangle';s.frequency.value=f;s.detune.setValueAtTime(c-2600,0);s.detune.setValueAtTime(c-2600,LAMP);s.detune.setTargetAtTime(c,LAMP,.2);g.gain.value=v;s.connect(g).connect(pan(p)).connect(lp);s.start()}));
    /* air */
    hiss().connect(filt('bandpass',.8,[0,240],[1.2,420],[2.1,1500],[3.1,300])).connect(gain([0,0],[.3,.02],[1.3,.09],[2.05,.24],[2.9,.02],[3.4,0])).connect(o);
    /* the needle, and the groove under it */
    tap(NEEDLE,72,.6,.2);tap(NEEDLE+.03,140,.16,.08);
    const cr=O.createBuffer(2,sr*3|0,sr);for(let c=0;c<2;c++){const d=cr.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.012;for(let k=0;k<62;k++){const at=Math.random()*(d.length-200)|0,a=(Math.random()**3*.75+.08)*(Math.random()<.5?-1:1);for(let i=0;i<60;i++)d[at+i]+=a*Math.exp(-i/9)*(Math.random()*.6+.4)}}
    const cs=O.createBufferSource();cs.buffer=cr;const cv=O.createGain();cv.gain.setValueAtTime(.34,NEEDLE);cv.gain.setValueAtTime(.34,2.6);cv.gain.linearRampToValueAtTime(0,4.3);cs.connect(filt('highpass',.5,[0,900])).connect(cv).connect(o);cs.start(NEEDLE+.05);
    /* the ring as it lands */
    [[659.25,.1,0],[987.77,.075,.05]].forEach(([f,v,d])=>{const t=HAND-.06+d,s=O.createOscillator(),g=O.createGain();s.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+1.5);s.connect(g);g.connect(o);g.connect(hall);s.start(t);s.stop(t+1.6)});
    return O.startRendering()}
  /* leaving early takes the sound down with it; a finished film lets the chord ring out over the hero */
  function stop(){const early=!over;over=true;load.abort(); /* a film that came too late stops downloading */if(early&&snd){snd.g.gain.setTargetAtTime(0,snd.A.currentTime,.06);setTimeout(()=>snd.A.close().catch(()=>{}),400)}if(AC&&!snd)AC.close().catch(()=>{});setTimeout(()=>{video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url)},700)}
  return {ready,play,stop,score,video}};
