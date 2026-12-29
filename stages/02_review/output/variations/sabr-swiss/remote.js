/* Phone remote, the deck's end. Nothing connects until someone opens the pairing card. After that an open SABR tab answers, the one with the record first.
   Taps run the deck's own needle, motor and flip, so the rules hold: no skipping, and a side has to end before it can be flipped. */
(function(){
  var AB='0123456789ABCDEFGHJKMNPQRSTVWXYZ',room=null,ctl=null,last='',idleAt=Date.now(),wasOn=false,fails=0,seen=false,card=null,live=false,picking=false,adding=false;
  function get(k){try{return localStorage.getItem(k)}catch(e){return null}}function put(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}
  function norm(s){return String(s).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'')}
  function code(){var c=get('sabr:room');if(!/^[0-9A-Z]{12}$/.test(c||'')){c=Array.from(crypto.getRandomValues(new Uint8Array(12)),function(b){return AB[b%32]}).join('');put('sabr:room',c)}return c}
  function show(c){return c.match(/.{4}/g).join(' ')}
  function post(b,keep){return fetch('/api/remote',{method:'POST',keepalive:!!keep,headers:{'Content-Type':'application/json','x-room':room,'x-as':'deck'},body:JSON.stringify(b)})}

  /* ---- what the deck is doing ---- */
  function mode(){if(!mounted||!tracks.length)return'none';if(finished)return'done';if(pendingFlip)return flipReady&&!flipBusy?'flip':'turning';
    if(needleBusy)return'lowering';if(liftTarget!==0)return'lifted';return motor&&!st.paused?'playing':'stopped'}
  function state(){var m=mode();if(m==='none')return{mode:m,can:inside()};var t=tracks[cur],s=sides[side],p=Math.min(est(),t.dur),fl=pendingFlip;
    if(fl){t=tracks[s.to];p=t.dur}
    return{mode:m,can:true,id:album.id||'',fin:window.deckFinish?deckFinish.current:'',title:t.title,artist:(t.artists||[])[0]||album.artist||'',album:album.name,cover:album.cover||'',side:side,sides:sides.length,n:(fl?s.to:cur)-s.from+1,of:s.to-s.from+1,
      pos:p,dur:t.dur,before:t.start-s.start,segs:tracks.slice(s.from,s.to+1).map(function(x){return x.dur}),start:s.start,all:tracks.map(function(x){return x.dur}),brk:sides.length>1?sides[1].from:0,vol:Math.round(vol*100),names:tracks.slice(s.from,s.to+1).map(function(x){return x.title}),lyr:DEMO?'off':t.e?'explicit':expOf(album.id)===false?'clean':''}}
  function push(re){if(!ctl||!live||!line||performance.now()<hold&&!re)return;var s=state(),k=[s.mode,s.can,s.id,s.title,s.side,s.album,s.fin,s.vol].join('|');if(!re&&k===last)return;last=k;if(re)s.re=re;
    /* the phone counts on from here, so allow for the time this takes to arrive */
    var t0=performance.now();sent=s.mode==='playing'?{p:s.pos,t:t0}:null;if(sent)s.pos=Math.min(s.dur,s.pos+lag);
    return post({state:s}).then(function(r){if(!r.ok)throw 0;lag=Math.min(.15,(performance.now()-t0)*.0004);slip=0;return r.json()}).then(function(r){if(r.phones)used()})
      /* tried again after a pause that grows, not twice a second */
      .catch(function(){last='';slip++;hold=performance.now()+Math.min(30000,1000*Math.pow(2,slip))})}
  var hold=0,slip=0;
  /* a seek, a stall or a resync moves the clock without changing anything else; the phone's karaoke needs to know */
  var lag=0,sent=null;function moved(){var n=performance.now();return sent&&n-sent.t>3000&&mode()==='playing'&&Math.abs(est()-sent.p-(n-sent.t)/1000)>.35}
  setInterval(function(){if(!ctl)return;if(moved())last='';push();if(mode()==='playing')idleAt=Date.now();else if(Date.now()-idleAt>3*36e5)stop()},500);

  /* ---- a tap. In a hidden tab the browser freezes animation and slows timers, so the arm is put where it is going first ---- */
  function run(c){var m=mode(),hid=document.hidden||performance.now()-lastT>250; /* lastT: the deck's last drawn frame. A covered window can stop drawing without being "hidden" */
    
    if(c==='pause'&&m==='playing'){if(!hid)return startStop();motor=false;selfUntil=Date.now()+3000;player.pause();save();updateNeedleBtn();return}
    if(c==='play'&&m==='stopped'){if(!hid)return startStop();conn.clear();motor=true;selfUntil=Date.now()+3000;startFx();fxRate(1,0);player.resume();updateNeedleBtn();return}
    if((c==='play'||c==='lower')&&m==='lifted'){
      /* the deck is asking "Pick up at Side B, track 2?": from the phone, Play means yes */
      if(resumeT&&!resumeT.gone){if(hid)preset(0);var b=resumeT.li.querySelector('.tAct');if(b)return b.click()}
      if(hid)preset(0);return lowerNeedle()}
    if(c==='lift'&&(m==='playing'||m==='stopped'))return raiseNeedle();
    if(c==='flip'&&m==='flip'){if(!hid)return doFlip();
      /* doFlip skips the toss in a hidden tab; a window that has stopped drawing needs the same, or it waits for a frame forever */
      armPhi=REST;recSpeed=0;lift=1;Object.defineProperty(document,'hidden',{configurable:true,value:true});
      return doFlip().finally(function(){delete document.hidden})}}
  function preset(l){armPhi=phiAt(sideProgress());lift=l}
  /* the deck's own volume, so its fader moves too; without the fader's clicks, which would come out of the computer's speakers */
  function volume(v){if(!mounted||!isFinite(v))return;var q=window.D3quietVol;window.D3quietVol=true;try{setVol(v/100)}finally{window.D3quietVol=q}}
  /* ---- browsing from the phone. The phone has demo.json too, so a record in it is sent as just its id; the ones people added go with their details. No Spotify requests */
  function inside(){return $('#gate').hidden&&CRATES.length>0&&!!crates[CRATES[0].key]}
  async function records(c){var C=crates[c.key];
    if(C&&(C.loaded||c.key==='mine'||c.key==='yours')){if(!C.loaded)await loadCrate(C);return C.all||[]}
    /* a crate that hasn't been scrolled to yet: the pinned records and any already looked up */
    if(!disc)disc=await fetch('discover.json',{cache:'no-cache'}).then(function(r){return r.json()});
    var seenIds=jget('ftb:disc2',{});return(disc[c.key]||[]).map(function(x){var h=x.id?x:seenIds[x.artist+'|'+x.title];return h&&h.id?{id:h.id,cover:h.cover,name:x.title,artist:x.artist,year:x.year}:{missing:1}}).sort(byYear)}
  async function sendCrates(re){if(!inside())return;var D=await demoLoad().catch(function(){return{}}),out=[],one;
    for(var i=0;i<CRATES.length;i++){var c=CRATES[i],L=(await records(c).catch(function(){return[]})).filter(function(a){return a&&a.id&&!a.missing});
      one=null;L.forEach(function(a){var r=D[a.id]?a.id:[a.id,a.name||'',a.artist||'',a.cover||''],n=JSON.stringify(r).length+1;if(!one||one.size+n>11000)out.push(one={k:c.key,t:c.title,rows:[],size:0});one.rows.push(r);one.size+=n})}
    for(var j=0;j<Math.max(1,out.length);j++){var p=out[j]||{k:'',t:'',rows:[]};await post({list:{re:re,i:j,of:Math.max(1,out.length),k:p.k,t:p.t,rows:p.rows}})}}
  /* the phone has already asked "this takes X off", so the deck doesn't ask again. stopAll keeps the place in the old record */
  async function pick(id){if(picking||!inside())return;picking=true;
    try{for(var n=0;zooming&&n<30;n++)await sleep(100);
      if(mounted&&album&&album.id===id&&!finished)return;
      var C=null,a=null;for(var i=0;i<CRATES.length&&!a;i++){a=(await records(CRATES[i]).catch(function(){return[]})).find(function(x){return x.id===id});if(a)C=crates[CRATES[i].key]}
      if(!a)return;
      if($('#switch').open)closeSwitch();if(mounted)stopAll();
      var hid=document.hidden||performance.now()-lastF>400,at=C&&C.loaded?C.albs.findIndex(function(x){return x.id===id}):-1;
      /* someone is looking at the crates: the record flies out of its sleeve as if they had picked it there */
      if(!hid&&!$('#home').hidden&&at>=0&&!calm.matches){window.sabrGo('crate-'+C.key);await sleep(750);active=C;select(C,at);await sleep(650);return await openFromShelf(C)}
      window.sabrGo('');openedFrom=C&&C.loaded?C:null;await openAlbum({id:a.id,name:a.name,artist:a.artist,year:a.year,date:a.date,cover:a.cover},{quiet:true});scrollTo(0,0)}
    finally{picking=false}}
  var lastF=0,calm=matchMedia('(prefers-reduced-motion: reduce)');(function f(t){lastF=t||0;requestAnimationFrame(f)})();
  function take(msg){idleAt=Date.now();if(msg.cmd!=='hello')used();seen=true;if(msg.cmd==='hello')adding=false;paintCard();if(msg.cmd==='vol')return volume(msg.v); /* a drag sends several a second: the half-second push reports where it ends up */
    if(!get('sabr:paired'))put('sabr:paired','1');if(card&&card.open)paintCard();
    if(msg.cmd==='crates')return sendCrates(msg.id).catch(function(e){console.warn('remote',e)});
    if(msg.cmd==='pick')return pick(msg.a).catch(function(e){console.warn('remote',e)}).then(function(){push(msg.id)});
    if(msg.cmd!=='hello')try{Promise.resolve(run(msg.cmd)).catch(function(){})}catch(e){console.warn('remote',e)}
    push(msg.id)}

  /* ---- the line to the relay. A read loop, not timers, so it keeps up in a background tab ---- */
  /* An open line keeps a server running, so it is held only while a phone is about: for 25 minutes (longer than a side) after one was last here.
     Then the deck naps: it asks every 15 seconds whether a phone has come back. A worker keeps the time, because a hidden tab's own timers slow to one a minute */
  var AWAKE=25*6e4,line=false,once=Date.now()-(+get('sabr:rmAt')||0)<7*864e5,saved=0,nudge=function(){};
  function used(){var n=Date.now();if(n-saved>6e4){saved=n;put('sabr:rmAt',n)}}
  function awake(){if(once){once=false;return true}return Date.now()-(+get('sabr:rmAt')||0)<AWAKE||!!(card&&card.open)}
  function nap(c){return new Promise(function(done){var n=0,w=null,t=0,u='',busy=false;
    function end(){if(w)w.terminate();clearInterval(t);if(u)URL.revokeObjectURL(u);c.signal.removeEventListener('abort',end);nudge=function(){};done()}
    nudge=end;c.signal.addEventListener('abort',end);
    function look(){if(busy)return;busy=true;fetch('/api/remote',{headers:{'x-room':room,'x-as':'deck','x-nap':n++%4?'1':'2'},signal:c.signal,cache:'no-store'}).then(function(r){return r.ok?r.json():{}}).then(function(j){busy=false;if(j.wake){once=true;end()}},function(){busy=false;n=0})}
    try{u=URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},15000)'],{type:'text/javascript'}));w=new Worker(u);w.onmessage=look;w.onerror=function(){w=null;t=setInterval(look,15000)}}catch(e){t=setInterval(look,15000)}
    look()})}
  async function listen(c){
    while(!c.signal.aborted){
      if(!awake()){await nap(c);continue}
      try{var up=false,r=await fetch('/api/remote',{headers:{'x-room':room,'x-as':'deck'},signal:c.signal,cache:'no-store'});if(!r.ok)throw new Error(r.status);
        var rd=r.body.pipeThrough(new TextDecoderStream()).getReader(),b='';
        for(;;){var x=await rd.read();if(x.done)break;b+=x.value;var i;while((i=b.indexOf('\n\n'))>=0){var ev=b.slice(0,i);b=b.slice(i+2);
          if(ev.indexOf('event: ready')===0){up=line=true;fails=0;hold=0;last='';push();paintCard()}else if(ev.indexOf('data: ')===0)take(JSON.parse(ev.slice(6)))}}
        if(!up)throw 0;line=false
      }catch(e){line=false;if(c.signal.aborted)return;fails++;paintCard();await new Promise(function(r){setTimeout(r,Math.min(30000,1500*fails))})}}}
  /* one tab at a time: putting a record on takes the remote over from another tab; a tab without one waits its turn */
  function start(steal){if(ctl&&!steal)return;stop();room=code();var c=ctl=new AbortController();idleAt=Date.now();
    var go=function(){if(ctl!==c)return;live=true;return listen(c)};
    if(!navigator.locks)return go();
    navigator.locks.request('sabr-remote',steal?{steal:true}:{signal:c.signal},go).catch(function(){if(ctl===c){c.abort();ctl=null;live=line=false;last='';setTimeout(wait,1000)}})}
  function stop(){if(ctl){ctl.abort();ctl=null;live=line=false;last=''}}
  function wait(){if(!ctl&&get('sabr:paired'))start()}
  setTimeout(wait,1500);
  setInterval(function(){if(mounted!==wasOn){wasOn=mounted;if(mounted&&!live&&get('sabr:paired'))start(true)}},700);
  addEventListener('pointerdown',function(){if(!ctl&&get('sabr:paired'))start(mounted)},{passive:true});
  addEventListener('pagehide',function(){if(ctl&&live)post({state:{mode:'off'}},true).catch(function(){})});
  addEventListener('pageshow',function(e){if(e.persisted){last='';push()}});

  /* ---- the pairing card ---- */
  function qr(t){var q=qrcode(0,'M');q.addData(t);q.make();var n=q.getModuleCount(),d='';for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(q.isDark(y,x))d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
    return '<svg viewBox="0 0 '+(n+8)+' '+(n+8)+'" role="img" aria-label="QR code for the phone remote" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h'+(n+8)+'v'+(n+8)+'H0z"/><path fill="#0a0a0a" d="'+d+'"/></svg>'}
  function link(){return location.origin+'/remote#'+code()}
  function lib(){return window.qrcode?Promise.resolve():new Promise(function(ok,no){var s=document.createElement('script');s.src='/remote/qrcode.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
  function paintCard(){if(!card)return;var p=card.querySelector('.rmSt');var on=seen&&!adding&&fails<2;p.textContent=fails>1?'Can’t reach the remote service. Trying again.':'Waiting for your phone or tablet.';
    if(card.classList.contains('on')!==on){card.classList.toggle('on',on);card.querySelector('h2').textContent=on?'You’re Connected':'Connect a Phone or Tablet';if(on&&card.open)card.querySelector('.rmDone').focus()}}
  async function open(){
    if(!card){card=document.createElement('dialog');card.id='sabrRemote';card.setAttribute('aria-labelledby','rmH');
      card.innerHTML='<div class="rmTop"><h2 id="rmH">Connect a Phone or Tablet</h2><button type="button" class="rmX" aria-label="Close">Close</button></div>'+
        '<div class="rmGrid"><div class="rmQr"></div><div><ol class="rmO"><li>Open the camera on your phone or tablet.</li><li>Point it at this code and tap the link.</li><li>Your phone shows you the rest.</li></ol><p class="rmSt" role="status"></p>'+
        '<p class="rmS">No camera? Open <b>'+location.host+'/remote</b> and type</p><p class="rmC"></p></div></div>'+
        '<div class="rmOk"><p>Pick records, play, pause and flip from where you’re sitting. Keep SABR open on this computer: the music plays here.</p><div><button type="button" class="rmDone">Done</button><button type="button" class="rmMore">Connect another</button><button type="button" class="rmNew">Disconnect all</button></div></div>'+
        '<form class="rmW"><label for="rmWi">Using the SABR widget? Type the code it shows.</label><div><input id="rmWi" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="16" placeholder="0000 0000 0000"><button>Link widget</button></div></form>';
      document.body.appendChild(card);
      card.addEventListener('click',function(e){if(e.target===card)card.close()});card.querySelector('.rmX').onclick=card.querySelector('.rmDone').onclick=function(){card.close()};card.querySelector('.rmMore').onclick=function(){adding=true;paintCard()};card.addEventListener('close',function(){adding=false});
      /* the shelf's and deck's own keys stay quiet while you type a code */
      card.addEventListener('keydown',function(e){e.stopPropagation()});
      card.querySelector('.rmNew').onclick=function(){post({state:{mode:'off'}}).catch(function(){});stop();put('sabr:room',null);put('sabr:paired',null);put('sabr:rmAt',null);seen=false;fails=0;fill();start();toast('Phones and widgets are disconnected. This is a new code.')};
      card.querySelector('form').onsubmit=async function(e){e.preventDefault();var i=card.querySelector('#rmWi'),c=norm(i.value);if(c.length!==12)return toast('The widget’s code has 12 characters.');
        try{var r=await post({link:c});if(!r.ok)throw 0;put('sabr:paired','1');i.value='';toast('Widget linked. Tap Refresh on it.')}catch(x){toast('Couldn’t link the widget. Check the code and your connection, then try again.')}}}
    if(ask)ask.remove(),ask=null;put('sabr:asked','1');
    try{await lib()}catch(e){return toast('Couldn’t load the QR code. Check your connection.')}
    fill();if(!live)start(true);paintCard();if(!card.open)card.showModal();nudge()}
  function fill(){card.querySelector('.rmQr').innerHTML=qr(link());card.querySelector('.rmC').textContent=show(code());paintCard()}
  window.sabrRemote=open;

  /* the invitation: once, when a record has been playing a little while and nobody has connected a phone. Beside the deck, never over it, and gone for good after either answer */
  var ask=null,played=0;
  setInterval(function(){if(get('sabr:paired')||get('sabr:asked')){if(ask)ask.remove(),ask=null;return}
    var ok=document.body.dataset.view==='player'&&!document.querySelector('dialog[open]');played=ok&&mode()==='playing'?played+1:ask?played:0;
    if(ask){ask.hidden=!ok;return}if(played<12||document.hidden)return;
    ask=document.createElement('aside');ask.id='sabrAsk';ask.setAttribute('aria-label','Phone remote');ask.innerHTML='<h2>Sit Back</h2><p>Pick records, play and flip from your phone or tablet.</p><div><button type="button">Connect</button><button type="button">Not now</button></div>';
    var b=ask.querySelectorAll('button');b[0].onclick=function(e){e.stopPropagation();open()};b[1].onclick=function(e){e.stopPropagation();put('sabr:asked','1');ask.remove();ask=null};document.body.appendChild(ask)},1000);
  var css=document.createElement('style');css.textContent='#sabrRemote .rmO{margin:0 0 24px;padding:0;list-style:none;counter-reset:r}#sabrRemote .rmO li{counter-increment:r;display:grid;grid-template-columns:32px 1fr;padding:4px 0}#sabrRemote .rmO li::before{content:counter(r);font-weight:600;color:var(--muted)}#sabrRemote h2{max-width:11em}#sabrRemote .rmOk{display:none}#sabrRemote.on .rmOk{display:block}#sabrRemote.on :is(.rmGrid,.rmW){display:none}#sabrRemote .rmOk p{max-width:34em;margin-bottom:32px}#sabrRemote .rmOk div{display:flex;align-items:center;gap:24px}'+
    '#sabrRemote .rmDone,#sabrAsk button:first-child{height:48px;padding:0 24px;background:var(--fg);color:var(--bg);font:600 15px var(--sans);border:1px solid var(--fg);text-decoration:none;cursor:pointer}'+
    '#sabrAsk{position:fixed;z-index:40;right:6.5vw;top:50%;transform:translateY(-50%);width:min(240px,17vw);color:var(--fg);font:500 15px/1.4 var(--sans);letter-spacing:-.01em;animation:sabrAsk .5s cubic-bezier(.22,1,.36,1) both}#sabrAsk h2{margin:0 0 8px;font:600 32px/1 var(--sans);letter-spacing:-.04em}#sabrAsk p{margin:0 0 24px;color:var(--muted)}#sabrAsk div{display:flex;align-items:center;gap:24px}#sabrAsk button:last-child{height:48px;padding:0;background:none;border:0;color:var(--fg);font:500 15px var(--sans);text-decoration:underline;text-underline-offset:4px;cursor:pointer}@keyframes sabrAsk{from{opacity:0}}@media(max-width:1180px){#sabrAsk{width:170px;right:24px}#sabrAsk h2{font-size:26px}#sabrAsk div{flex-direction:column;align-items:flex-start;gap:4px}}@media(prefers-reduced-motion:reduce){#sabrAsk{animation:none}}';document.head.appendChild(css);

  /* ---- ways in: the sidebar, and the player's Settings ---- */
  var L=document.querySelector('.rLinks');if(L){var a=document.createElement('button');a.type='button';a.textContent='Remote';a.onclick=function(e){e.stopPropagation();open()};L.appendChild(a)}
  var fr=document.getElementById('finRow');if(fr){var d=document.createElement('div');d.className='spSeg rmRow';d.innerHTML='<span>Phone remote</span><button type="button" class="btn">Connect</button>';d.querySelector('button').onclick=function(e){e.stopPropagation();open()};fr.after(d)}
})();
