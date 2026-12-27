/* Karaoke on the phone remote. The words come from LRCLIB, as they do on SABR; the time comes from what the deck reports.
   Which entry to use is decided in lyrics.js, shared with SABR. The first block here is copied from site/index.html (p132 to p185) so both screens pick the same words and light them at the same moment: change them together */
(function(){
function cleanTitle(t){const o=(t||'').trim();let x=o.replace(/\s+[-–—]\s+[^-–—]*\b(remaster(ed)?|remix|mono|stereo|version|edit|live|demo|mix|bonus track|anniversary)\b.*$/i,'')
  .replace(/\s*[\(\[](feat\.?|ft\.?|with)\s[^\)\]]*[\)\]]/ig,'').replace(/\s*[\(\[][^\)\]]*\b(remaster(ed)?|version|edit|mono|stereo|deluxe)\b[^\)\]]*[\)\]]/ig,'').trim();return x||o}
const lyrClean=t=>cleanTitle(t||'').replace(/\s*[\(\[](feat\.?|ft\.?|with|prod\.?)[^\)\]]*[\)\]]/ig,'').trim();
function lrcParse(txt){
  const out=[];for(const raw of (txt||'').split(/\r?\n/)){
    const tags=[...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];if(!tags.length)continue;
    const body=raw.replace(/\[[^\]]*\]/g,'');
    /* enhanced LRC: <mm:ss.xx> before each word. Kept only for lines sung once, where the word times can be trusted */
    let words=null;if(tags.length===1&&/<\d+:\d+(?:\.\d+)?>/.test(body)){words=[...body.matchAll(/<(\d+):(\d+(?:\.\d+)?)>([^<]*)/g)].map(m=>({t:+m[1]*60+ +m[2],w:m[3]})).filter(x=>x.w.trim());if(!words.length)words=null}
    const text=(words?words.map(x=>x.w).join(''):body.replace(/<[^>]*>/g,'')).replace(/\s+/g,' ').trim();
    for(const m of tags)out.push(words?{t:+m[1]*60+ +m[2],text,words}:{t:+m[1]*60+ +m[2],text})}
  out.sort((a,b)=>a.t-b.t);
  /* p185: an empty stamp is the singer stopping. It closes the line before it, so the fill can end where the voice does.
     It becomes a dot marker only when the quiet is long enough to be an intro or an instrumental break, not a breath between lines */
  const L=[];out.forEach((l,i)=>{
    if(l.text){L.push(l);return}
    const prev=L[L.length-1];if(prev&&!prev.gap&&prev.end==null&&l.t>prev.t)prev.end=l.t;
    const nx=out.slice(i+1).find(x=>x.text);if(!nx||prev?.gap)return;
    if(nx.t-l.t>=(L.length?5:3))L.push({t:l.t,text:'',gap:true})});
  return L;
}
const PROF=/\b(?:fuck|shit|bitch|nigga|nigger|pussy|motherfuck)\w*/gi,CENS=/\w\*+\w*|\*{2,}|(?:^|\s)(?:f|fu|sh|b|bi|n|ni|m|p|d)-(?=[\s,.!?"')\]]|$)/gim;
function lyrVer(x){const s=x?.syncedLyrics||x?.plainLyrics||'';if(!s)return '';const c=(s.match(CENS)||[]).length,p=(s.match(PROF)||[]).length;return c>=2&&c>=p?'clean':p?'explicit':''}
const lyrSyl=w=>{const s=w.toLowerCase().replace(/[^\p{L}]/gu,'');return s?Math.max(1,(s.match(/[aeiouy\u00e0-\u00ff]+/g)||[]).length):0};
function lyrEst(d){
  const L=d.lines;
  L.forEach((l,i)=>{if(l.gap||l.words||!l.text)return;
    const parts=l.text.match(/\S+\s*/g);if(!parts||!parts.length)return;
    const next=L.slice(i+1).find(x=>x.t>l.t),nt=next?next.t:l.t+5,closed=l.end>l.t&&l.end<=nt+.01,room=Math.max(.5,(closed?l.end:nt)-l.t);
    const wt=parts.map((p,k)=>Math.max(.8,lyrSyl(p)+(k<parts.length-1&&/[,;:.!?\u2026\u2014]\s*$/.test(p)?.7:0))),sum=wt.reduce((a,b)=>a+b,0),natural=sum*.3+.25;
    const span=closed||room<=Math.max(4,natural*2.5)?room-Math.min(.12,room*.05):Math.min(room*.92,Math.max(natural*1.5,room*.68,1.2));
    let at=l.t;l.words=parts.map((w,k)=>{const o={t:at,w};at+=span*wt[k]/sum;return o});l.est=true;l.we=l.t+span});
}

/* s: the deck's state, for its title, artist, album, length and which version is on (lyr: explicit, clean or not known) */
const mem=new Map(),key=s=>s.title+'|'+s.album+'|'+Math.round(s.dur);
/* words already found stay on the phone, the last 40 songs, so playing a record again asks for nothing */
try{localStorage.removeItem('sabr:words');JSON.parse(localStorage.getItem('sabr:words2')||'[]').forEach(([k,d])=>mem.set(k,d))}catch{}
function store(){try{localStorage.setItem('sabr:words2',JSON.stringify([...mem].filter(([,d])=>d.lines.length).slice(-40)))}catch{}}
/* LRCLIB allows about one request a second from a home, and SABR on the computer shares that. So these go one at a time, spaced out, and when it says wait, they wait as long as it says */
let line=Promise.resolve();const rest=ms=>new Promise(r=>setTimeout(r,ms));
function ask(q,path){const p=line.then(async()=>{for(let n=0;n<4;n++){const c=new AbortController(),t=setTimeout(()=>c.abort(),6000);let hold=1200;
  try{const r=await fetch('https://lrclib.net/api/'+path+'?'+new URLSearchParams(q),{signal:c.signal});if(r.ok)return await r.json();if(r.status===404)return null;if(r.status!==429)return;hold=Math.min(10,+r.headers.get('retry-after')||1)*1000+400+600*Math.random()*(n+1)}catch{return}finally{clearTimeout(t)}
  await rest(hold)}});line=p.catch(()=>{}).then(()=>rest(1200));return p}
async function find(s){const k=key(s);if(mem.has(k))return mem.get(k);
  const {j,answered}=await sabrWords({title:s.title,name:lyrClean(s.title),artist:(s.artist||'').split(',')[0].trim(),who:s.artist||'',album:s.album||'',dur:s.dur,want:s.lyr},ask,lyrVer);
  const d=j&&j.syncedLyrics?{kind:'synced',lines:lrcParse(j.syncedLyrics)}:j&&j.plainLyrics?{kind:'plain',lines:j.plainLyrics.split(/\r?\n/).map(text=>({text:text.trim()}))}:j&&j.instrumental?{kind:'instr',lines:[]}:{kind:answered?'none':'fail',lines:[]};
  /* a bare note mark is an instrumental break: the same dots as a long quiet */
  if(d.kind==='synced'){d.lines.forEach(l=>{if(/^[\s\u2669-\u266f]+$/.test(l.text)){l.text='';l.gap=true;delete l.words}});lyrEst(d)}if(d.kind!=='fail'){mem.set(k,d);store()}return d}

/* one question at a time for each song, whoever asks. look() says whether there are words to sing: true, false, or nothing yet, and calls back once it knows. It gives the computer a head start on a new song, and tries again later if there was no answer */
const run=new Map(),wait=new Map();
function get(s){const k=key(s);if(mem.has(k))return Promise.resolve(mem.get(k));if(!run.has(k))run.set(k,find(s).finally(()=>run.delete(k)));return run.get(k)}
function look(s,done){const k=key(s);if(mem.has(k))return mem.get(k).lines.some(l=>l.text);if(!run.has(k)&&!(Date.now()<wait.get(k))){wait.set(k,Date.now()+20000);setTimeout(()=>get(s).then(r=>{done();if(r.kind==="fail")setTimeout(done,20000)}),2500)}}

/* timed line by line, enough of it, and inside the song's length: good enough to be the main thing on screen */
function good(s){const d=mem.get(key(s)),L=d&&d.kind==='synced'?d.lines.filter(l=>l.text):[];return L.length>3&&L[L.length-1].t<s.dur+2}

/* ---- on screen. The page gives it the state and the song's position; it draws only while it is open */
const $=i=>document.getElementById(i),V=$('kv'),O=$('kl'),N=$('kn'),calm=matchMedia('(prefers-reduced-motion: reduce)');
let on=false,hold=false,cur='',d=null,idx=-2,free=false,wl=null,at=()=>0,state=()=>null,tok=0,again=0;
function note(t){N.textContent=t;N.hidden=!t}
/* proper quotes and ellipses, on screen only: the words kept on the phone stay as LRCLIB has them */
const neat=t=>t.replace(/\.{3,}/g,'…').replace(/['`´]/g,'’').replace(/(^|[\s(\[])"/g,'$1“').replace(/"/g,'”');
/* where a long line breaks. The fewest rows that fit, then the breaks that leave them most even, with no word alone on a row when it can be helped, a break at a comma sooner than mid phrase, and none after a small word that belongs to the next one */
const WEAK=/^(a|an|the|to|of|in|on|at|by|for|from|with|and|or|but|so|if|as|than|that|my|your|his|her|our|their|its|this|these|no|not|i|i’m|i’ll|i’ve|i’d|you’re|we|we’re|he|she|they|it’s|don’t|can’t|won’t|gonna|wanna|un|une|le|la|les|de|du|des|el|los|las|y|et|en)$/i;
const END=/[,;:.!?…—)”]$/;
function breaks(w,sp,W,txt){const n=w.length,sum=[0];w.forEach(x=>sum.push(sum[sum.length-1]+x));const len=(a,b)=>sum[b]-sum[a]+sp*(b-a-1);if(n<2||len(0,n)<=W)return[];
  let R=1,a=0;for(let b=1;b<=n;b++)if(b-a>1&&len(a,b)>W){R++;a=b-1}
  const goal=(len(0,n)-sp*(R-1))/R,C=[...Array(R+1)].map(()=>Array(n+1).fill(Infinity)),from=C.map(()=>[]);C[0][0]=0;
  for(let r=1;r<=R;r++)for(let b=r;b<=n;b++)for(let a=r-1;a<b;a++){const l=len(a,b);if(C[r-1][a]===Infinity||(l>W&&b-a>1))continue;
    let c=C[r-1][a]+((l-goal)/W)**2;if(b-a===1&&n>2)c+=l<W*.35?.4:.2;
    if(b<n){const t=txt[b-1];if(END.test(t))c-=.07;else if(WEAK.test(t.replace(/^[(“’]+/,'')))c+=.1;
      /* nor one word of a phrase cut off from the rest of it */
      if(b-a>1&&END.test(txt[b-2]))c+=.08;if(b+1<n&&END.test(txt[b]))c+=.08}
    if(c<C[r][b]){C[r][b]=c;from[r][b]=a}}
  const out=[];for(let r=R,b=n;r>1;r--){b=from[r][b];out.unshift(b)}return out}
/* set again whenever the room for the words or their size changes: turned, or the controls coming and going */
let set='';
function wrap(){const f=getComputedStyle(O).fontSize,k=V.clientWidth+f;if(k===set||!V.clientWidth||!O.children.length)return;const first=!set;set=k;
  const L=[...O.children].filter(li=>li._w);L.forEach(li=>{li.classList.remove('loose');li.querySelectorAll('br').forEach(b=>b.remove())});if(!L.length)return;
  const cs=getComputedStyle(L[0]),W=Math.floor(L[0].clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight))-1,sp=parseFloat(f)*.26,all=L.map(li=>li._w.map(x=>x.offsetWidth));
  L.forEach((li,i)=>{const w=all[i];if(w.some(x=>x>W))return li.classList.add('loose');breaks(w,sp,W,li._w.map(x=>x.textContent)).forEach(b=>li.insertBefore(document.createElement('br'),li._w[b]))});
  O.style.transition='none';centre();O.offsetWidth;O.style.transition='';if(!first&&!calm.matches)O.animate([{opacity:0},{opacity:0,offset:.3},{opacity:1}],{duration:600,easing:'ease-out'})}
if(document.fonts)document.fonts.addEventListener('loadingdone',()=>{set=''});
function paint(){set='';O.textContent='';O.style.transform='';V.scrollTop=0;idx=-2;free=false;V.className=d?d.kind:'';
  note(!d?'Finding the words':{instr:'Instrumental',none:'No lyrics for this one yet',fail:'Couldn’t get the words. Check this phone’s internet connection.'}[d.kind]||'');if(!d||!d.lines.length)return;
  d.lines.forEach(l=>{const li=document.createElement('li');if(l.gap){li.className='gap';li.innerHTML='<i></i><i></i><i></i>'}else if(l.text){li.dir='auto';li._w=(l.words?l.words.map(x=>x.w.trim()):l.text.split(/\s+/)).map(t=>{const w=document.createElement(l.words?'span':'bdi');w.textContent=neat(t);li.append(w,' ');return w})}else li.textContent='\u00a0';O.append(li)});
  const c=document.createElement('li');c.className='src';c.textContent='Lyrics from LRCLIB';O.append(c)}
async function load(s){const k=key(s);if(k===cur&&(!d||d.kind!=='fail'||Date.now()<again))return;cur=k;d=null;paint();const t=++tok,r=await get(s);if(t!==tok)return;d=r;again=Date.now()+15000;paint();
  /* the next song on this side is ready before it starts; a guess at its artist, so only a sure find is kept */
  const nx=(s.names||[])[s.n];if(nx&&s.segs[s.n])setTimeout(()=>{const q=Object.assign({},s,{title:nx,dur:s.segs[s.n]});if(!mem.has(key(q)))get(q).then(x=>{if(x.kind!=='synced'){mem.delete(key(q));store()}})},1500)}
function frame(){if(!on)return;requestAnimationFrame(frame);const s=state();if(!s)return;load(s);if(!d||!d.lines.length)return;wrap();
  const pos=at(),L=d.lines;let i=-1;
  if(d.kind==='synced'){for(let k=0;k<L.length;k++){if(L[k].t<=pos+.18)i=k;else break}}else i=Math.floor(Math.min(.999,pos/(s.dur||1))*L.length);
  if(i!==idx){idx=i;for(let k=0;k<L.length;k++){const li=O.children[k],n=Math.abs(k-i);li.classList.toggle('now',k===i);li.classList.toggle('near',n===1||(i<0&&k===0));li.classList.toggle('far',n===2||n===3);li.classList.toggle('past',k<i)}
    centre(true)}
  const W=d.kind==='synced'&&i>=0&&L[i].words;if(!W)return;const sp=O.children[i]._w,t=pos+.06,nl=L.slice(i+1).find(x=>x.t>L[i].t),end=(nl?nl.t:L[i].t+6)-.08;
  for(let k=0;k<W.length;k++){const e=k+1<W.length?W[k+1].t:L[i].we??(L[i].end>W[k].t?L[i].end:Math.min(end,W[k].t+.9)),f=Math.max(0,Math.min(1,(t-W[k].t)/Math.max(.08,e-W[k].t))),p=Math.round(f*124-12);
    if(sp[k]._p!==p){sp[k]._p=p;sp[k].style.setProperty('--p',p+'%');sp[k].classList.toggle('on',f>0&&f<1)}}}
/* the line being sung sits in the middle; untimed words follow the song until a finger takes over */
function centre(glide){const li=O.children[Math.max(0,idx)];if(!li)return;const y=li.offsetTop+li.offsetHeight/2-V.clientHeight/2;if(d.kind==='plain'){if(!free)V.scrollTo({top:Math.max(0,y),behavior:glide&&!calm.matches?'smooth':'auto'})}else O.style.transform='translateY('+(-y).toFixed(1)+'px)'}
V.addEventListener('pointerdown',()=>{free=true},{passive:true});addEventListener('resize',()=>{if(on&&d)centre()});
/* asked for by hand, the words keep the screen on, because singing along means not touching the phone. When they came up by themselves the phone may sleep as usual */
async function wake(){try{if(on&&hold&&!wl&&!document.hidden){const l=await navigator.wakeLock.request('screen');if(!on||!hold)return l.release();wl=l;l.addEventListener('release',()=>{wl=null})}}catch{}}
document.addEventListener('visibilitychange',wake);
window.karaoke={look,good,set(v,s,p,h){state=s;at=p;hold=!!h;if(v===on){if(v&&hold)wake();return}on=v;if(v){wake();idx=-2;frame()}else if(wl)wl.release()}};
})();
