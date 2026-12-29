/* The phone remote's relay. The deck (SABR in a browser) and its remotes share a random 12-character pairing code, sent in a
   header so it never lands in a URL or a log. Only a hash of it is stored. Nothing about Spotify's login passes through here.
   GET  x-as: deck | phone   -> event stream (commands for the deck, state for a phone)
   GET  x-as: widget         -> the state once, as JSON, after asking the deck (a widget can't stream)
   POST {state}              -> the deck says what it is doing
   POST {cmd, wait}          -> a tap. wait: answer with the state the deck reports back (for the widget, which can't stream)
   POST {list}               -> the deck answers 'crates' with its records, in parts. Passed on, never stored
   POST {link}               -> the deck adopts the code its owner's widget is showing
   GET  x-as: deck, x-nap    -> a deck no phone has used for a while: has one come back? An open stream keeps a server running, so it isn't held for nobody.
                                x-nap: 2 also says the deck is still here */
const {createHash}=require('crypto');
const URL_=process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL,TOK=process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN;
const CODE=/^[0-9A-HJKMNP-TV-Z]{12}$/,CMDS=new Set(['hello','play','pause','lower','lift','flip','vol','crates','pick']),ALB=/^[A-Za-z0-9]{22}$/,COVER=/^https:\/\/[a-z0-9.-]+\.(scdn\.co|spotifycdn\.com)\//,DAY=86400,OPEN_MS=270e3;
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),key=c=>createHash('sha256').update('sabr:'+c).digest('hex').slice(0,32);

/* ---- two stores with the same five verbs: Upstash when it is configured, memory for the local preview ---- */
const upstash={
  async run(...cmds){const r=await fetch(URL_+'/pipeline',{method:'POST',headers:{Authorization:'Bearer '+TOK},body:JSON.stringify(cmds),signal:AbortSignal.timeout(5000)});
    if(!r.ok)throw new Error('store '+r.status);return (await r.json()).map(x=>{if(x.error)throw new Error(x.error);return x.result})},
  get:k=>upstash.run(['GET',k]).then(r=>r[0]),
  set:(k,v,s)=>upstash.run(['SET',k,v,'EX',s]),
  pub:(c,m)=>upstash.run(['PUBLISH',c,m]).then(r=>r[0]),
  save:(k,v,s,c)=>upstash.run(['SET',k,v,'EX',s],['PUBLISH',c,v]).then(r=>r[1]),
  take:k=>upstash.run(['GETDEL',k]).then(r=>r[0]),del:k=>upstash.run(['DEL',k]),
  async sub(c,on,signal,ready){const r=await fetch(URL_+'/subscribe/'+c,{method:'POST',headers:{Authorization:'Bearer '+TOK,Accept:'text/event-stream'},signal});
    if(!r.ok)throw new Error('store '+r.status);const d=new TextDecoder();let b='';
    for await(const x of r.body){b+=d.decode(x,{stream:true});let i;while((i=b.indexOf('\n'))>=0){const l=b.slice(0,i).trim();b=b.slice(i+1);
      if(l.startsWith('data:')){const m=l.slice(5).trim();if(m.startsWith('subscribe,'))ready();else if(m.startsWith('message,'))on(m.slice(m.indexOf(',',8)+1))}}}}};
const M=new Map(),S=new Map(),X=new Map(),kept=k=>{if(X.get(k)<Date.now()){M.delete(k);X.delete(k)}return M.get(k)??null};
const memory={get:async k=>kept(k),set:async(k,v,s)=>{M.set(k,v);X.set(k,Date.now()+s*1e3)},take:async k=>{const v=kept(k);M.delete(k);return v},del:async k=>void M.delete(k),pub:async(c,m)=>{const l=[...(S.get(c)||[])];l.forEach(f=>f(m));return l.length},
  save:async(k,v,s,c)=>{await memory.set(k,v,s);return memory.pub(c,v)},
  sub:(c,on,signal,ready)=>new Promise(r=>{if(!S.has(c))S.set(c,new Set());S.get(c).add(on);ready();signal.addEventListener('abort',()=>{S.get(c).delete(on);r()})})};

/* a light brake per warm instance, so one script can't use up the plan: 150 a minute for a pairing code, 900 for an address, since a whole office or campus can share one */
let hits=new Map(),minute=0;
function busy(k,max){const m=Math.floor(Date.now()/6e4);if(m!==minute){minute=m;hits=new Map()}const n=(hits.get(k)||0)+1;if(n>1||hits.size<20000)hits.set(k,n);return n>max}
async function body(req){if(req.body!==undefined)return(typeof req.body==='string'?JSON.parse(req.body):req.body)||{};
  let s='';for await(const c of req){s+=c;if(s.length>16384)throw new Error('big')}return JSON.parse(s||'{}')||{}}
const str=(v,n)=>typeof v==='string'?v.slice(0,n):'',num=(v,hi)=>Number.isFinite(v)?Math.max(0,Math.min(hi,Math.round(v*10)/10)):0;
const MODES=new Set(['none','playing','stopped','lifted','lowering','turning','flip','done','off']);
/* only known fields, at known sizes, ever reach a phone */
function rows(l){return(Array.isArray(l)?l:[]).slice(0,600).map(r=>typeof r==='string'?(ALB.test(r)?r:0):Array.isArray(r)&&ALB.test(r[0])?[r[0],str(r[1],140),str(r[2],140),COVER.test(r[3]||'')?str(r[3],300):'']:0).filter(Boolean)}
function clean(s){return{mode:MODES.has(s.mode)?s.mode:'none',can:s.can===true,id:ALB.test(s.id||'')?s.id:'',fin:s.fin==='white'?'white':'black',title:str(s.title,140),artist:str(s.artist,140),album:str(s.album,140),
  cover:COVER.test(s.cover||'')?str(s.cover,300):'',side:num(s.side,1),sides:num(s.sides,2),n:num(s.n,200),of:num(s.of,200),
  pos:num(s.pos,36000),dur:num(s.dur,36000),before:num(s.before,36000),segs:Array.isArray(s.segs)?s.segs.slice(0,60).map(v=>num(v,36000)):[],start:num(s.start,36000),all:Array.isArray(s.all)?s.all.slice(0,120).map(v=>num(v,36000)):[],brk:num(s.brk,120),vol:Number.isFinite(s.vol)?num(s.vol,100):null,names:Array.isArray(s.names)?s.names.slice(0,60).map(v=>str(v,80)):[],lyr:/^(explicit|clean|off)$/.test(s.lyr)?s.lyr:'',re:str(s.re,20),at:Date.now()}}

module.exports=async(req,res)=>{
  const json=(c,o)=>{res.statusCode=c;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(o))};
  const db=URL_&&TOK?upstash:process.env.VERCEL?null:memory;
  if(!db)return json(503,{error:'The remote is not set up yet.'});
  const code=String(req.headers['x-room']||''),slow=()=>{res.setHeader('Retry-After','60');return json(429,{error:'Too many taps. Wait a minute.'})};
  if(busy('a:'+String(req.headers['x-forwarded-for']||'local').split(',')[0],900))return slow();if(!CODE.test(code))return json(400,{error:'Bad code.'});if(busy('c:'+code,150))return slow();
  if(+req.headers['content-length']>65536)return json(413,{error:'Bad request.'});
  const deck=req.headers['x-as']==='deck';
  try{
    let k=key(code);if(!deck)k=await db.get('sabr:l:'+k)||k;
    const sk='sabr:s:'+k,toDeck='sabr:d:'+k,toPhone='sabr:p:'+k,nap='sabr:n:'+k,wake='sabr:w:'+k;
    if(req.method==='GET'&&deck&&req.headers['x-nap']){if(req.headers['x-nap']==='2')await db.set(nap,'1',150);return json(200,{wake:!!await db.take(wake)})}
    const ask=req.method==='GET'&&req.headers['x-as']==='widget';
    if(req.method==='GET'&&!ask){
      const ac=new AbortController(),stop=()=>ac.abort();
      req.on('close',stop);res.on('close',stop);const end=setTimeout(stop,OPEN_MS);
      /* nothing is sent until the store has the line, so a store that is down is an error the page backs off from, not a stream that ends at once */
      let beat=0;const late=setTimeout(stop,8e3),ready=()=>{clearTimeout(late);if(ac.signal.aborted)return;res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no'});res.write('event: ready\ndata: 1\n\n');beat=setInterval(()=>res.write(':\n\n'),20e3)};
      if(deck)db.del(nap).catch(()=>{});
      try{await db.sub(deck?toDeck:toPhone,m=>{if(beat)res.write('data: '+m+'\n\n')},ac.signal,ready)}catch(e){if(!ac.signal.aborted)console.warn('remote stream',e.message)}
      clearTimeout(late);clearTimeout(end);clearInterval(beat);return beat?res.end():json(503,{error:'The remote is having trouble. Try again.'})}
    if(!ask&&req.method!=='POST')return json(405,{error:'POST or GET.'});
    let b;try{b=ask?{cmd:'hello',wait:true}:await body(req)}catch{return json(400,{error:'Bad request.'})}
    if(deck&&b.link){if(!CODE.test(b.link))return json(400,{error:'Bad code.'});await db.set('sabr:l:'+key(b.link),k,DAY*365);return json(200,{ok:true})}
    if(deck&&b.state){const s=clean(b.state),phones=await db.save(sk,JSON.stringify(s),DAY,toPhone);if(s.mode==='off')await db.del(nap);return json(200,{ok:true,phones})}
    if(deck&&b.list){const l=b.list;await db.pub(toPhone,JSON.stringify({list:{re:str(l.re,20),i:num(l.i,200),of:num(l.of,200),k:str(l.k,20),t:str(l.t,60),rows:rows(l.rows)}}));return json(200,{ok:true})}
    if(!CMDS.has(b.cmd))return json(400,{error:'Bad request.'});
    if(b.cmd==='vol'&&!Number.isFinite(b.v))return json(400,{error:'Bad request.'});
    if(b.cmd==='pick'&&!ALB.test(b.a||''))return json(400,{error:'Bad request.'});
    /* the deck's stream reopens every few minutes; a tap that lands in that gap gets a second and third try */
    const id=Math.random().toString(36).slice(2,12),msg=JSON.stringify(b.cmd==='vol'?{cmd:'vol',id,v:num(b.v,100)}:b.cmd==='pick'?{cmd:'pick',id,a:b.a}:{cmd:b.cmd,id});
    let n=await db.pub(toDeck,msg);
    /* a napping deck looks in every 15 s. A phone saying hello has its own stream and hears it wake; anything else waits here for it */
    if(!n&&await db.get(nap)){await db.set(wake,'1',60);if(b.cmd==='hello'&&!b.wait)return json(200,{on:false,nap:true,now:Date.now()});
      for(let i=0;i<18&&!n;i++){await sleep(1000);n=await db.pub(toDeck,msg)}}
    else for(let i=0;i<2&&!n;i++){await sleep(500);n=await db.pub(toDeck,msg)}
    if(!n)return json(200,{on:false,now:Date.now()});
    if(!b.wait)return json(200,{on:true,id,now:Date.now()});
    for(let i=0;i<12;i++){await sleep(250);const s=JSON.parse(await db.get(sk)||'null');if(s&&s.re===id)return json(200,{on:true,now:Date.now(),state:s})}
    return json(200,{on:false,now:Date.now()});
  }catch(e){console.warn('remote',e.message);if(!res.headersSent)json(502,{error:'The remote is having trouble. Try again.'});else res.end()}
};
