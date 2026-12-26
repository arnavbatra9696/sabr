/* Phone remote, the deck's end. Nothing connects until someone opens the pairing card, and only the tab with the record answers.
   Taps run the deck's own needle, motor and flip, so the rules hold: no skipping, and a side has to end before it can be flipped. */
(function(){
  var AB='0123456789ABCDEFGHJKMNPQRSTVWXYZ',room=null,ctl=null,last='',idleAt=Date.now(),wasOn=false,fails=0,seen=false,card=null;
  function get(k){try{return localStorage.getItem(k)}catch(e){return null}}function put(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}
  function norm(s){return String(s).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'')}
  function code(){var c=get('sabr:room');if(!/^[0-9A-Z]{12}$/.test(c||'')){c=Array.from(crypto.getRandomValues(new Uint8Array(12)),function(b){return AB[b%32]}).join('');put('sabr:room',c)}return c}
  function show(c){return c.match(/.{4}/g).join(' ')}
  function post(b,keep){return fetch('/api/remote',{method:'POST',keepalive:!!keep,headers:{'Content-Type':'application/json','x-room':room,'x-as':'deck'},body:JSON.stringify(b)})}

  /* ---- what the deck is doing ---- */
  function mode(){if(!mounted||!tracks.length)return'none';if(finished)return'done';if(pendingFlip)return flipReady&&!flipBusy?'flip':'turning';
    if(needleBusy)return'lowering';if(liftTarget!==0)return'lifted';return motor&&!st.paused?'playing':'stopped'}
  function state(){var m=mode();if(m==='none')return{mode:m};var t=tracks[cur],s=sides[side],p=Math.min(est(),t.dur),fl=pendingFlip;
    if(fl){t=tracks[s.to];p=t.dur}
    return{mode:m,fin:window.deckFinish?deckFinish.current:'',title:t.title,artist:(t.artists||[])[0]||album.artist||'',album:album.name,cover:album.cover||'',side:side,sides:sides.length,n:(fl?s.to:cur)-s.from+1,of:s.to-s.from+1,
      pos:p,dur:t.dur,before:t.start-s.start,segs:tracks.slice(s.from,s.to+1).map(function(x){return x.dur}),start:s.start,all:tracks.map(function(x){return x.dur}),brk:sides.length>1?sides[1].from:0,vol:Math.round(vol*100),names:tracks.slice(s.from,s.to+1).map(function(x){return x.title})}}
  function push(re){if(!ctl)return;var s=state(),k=[s.mode,s.title,s.side,s.album,s.fin,s.vol].join('|');if(!re&&k===last)return;last=k;if(re)s.re=re;
    return post({state:s}).catch(function(){last=''})}
  /* a seek or a resync moves the clock without changing anything else */
  setInterval(function(){if(!ctl)return;push();if(mode()==='playing')idleAt=Date.now();else if(Date.now()-idleAt>3*36e5)stop()},500);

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
  function take(msg){idleAt=Date.now();seen=true;if(msg.cmd==='vol')return volume(msg.v); /* a drag sends several a second: the half-second push reports where it ends up */
    if(!get('sabr:paired'))put('sabr:paired','1');if(card&&card.open)paintCard();
    if(msg.cmd!=='hello')try{Promise.resolve(run(msg.cmd)).catch(function(){})}catch(e){console.warn('remote',e)}
    push(msg.id)}

  /* ---- the line to the relay. A read loop, not timers, so it keeps up in a background tab ---- */
  async function listen(c){
    while(!c.signal.aborted){
      try{var r=await fetch('/api/remote',{headers:{'x-room':room,'x-as':'deck'},signal:c.signal,cache:'no-store'});if(!r.ok)throw new Error(r.status);
        var rd=r.body.pipeThrough(new TextDecoderStream()).getReader(),b='';
        for(;;){var x=await rd.read();if(x.done)break;b+=x.value;var i;while((i=b.indexOf('\n\n'))>=0){var ev=b.slice(0,i);b=b.slice(i+2);
          if(ev.indexOf('event: ready')===0){fails=0;last='';push();paintCard()}else if(ev.indexOf('data: ')===0)take(JSON.parse(ev.slice(6)))}}
      }catch(e){if(c.signal.aborted)return;fails++;paintCard();await new Promise(function(r){setTimeout(r,Math.min(30000,1500*fails))})}}}
  /* one tab at a time: opening a record takes the remote over from another tab */
  function start(steal){if(ctl&&!steal)return;stop();room=code();var c=ctl=new AbortController();idleAt=Date.now();
    if(!navigator.locks)return listen(c);
    navigator.locks.request('sabr-remote',{steal:true},function(){return listen(c)}).catch(function(){if(ctl===c){c.abort();ctl=null}})}
  function stop(){if(ctl){ctl.abort();ctl=null;last=''}}
  setInterval(function(){if(mounted!==wasOn){wasOn=mounted;if(mounted&&get('sabr:paired'))start(true)}},700);
  addEventListener('pointerdown',function(){if(!ctl&&get('sabr:paired')&&mounted)start()},{passive:true});
  addEventListener('pagehide',function(){if(ctl)post({state:{mode:'off'}},true).catch(function(){})});
  addEventListener('pageshow',function(e){if(e.persisted){last='';push()}});

  /* ---- the pairing card ---- */
  function qr(t){var q=qrcode(0,'M');q.addData(t);q.make();var n=q.getModuleCount(),d='';for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(q.isDark(y,x))d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
    return '<svg viewBox="0 0 '+(n+8)+' '+(n+8)+'" role="img" aria-label="QR code for the phone remote" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h'+(n+8)+'v'+(n+8)+'H0z"/><path fill="#0a0a0a" d="'+d+'"/></svg>'}
  function link(){return location.origin+'/remote#'+code()}
  function lib(){return window.qrcode?Promise.resolve():new Promise(function(ok,no){var s=document.createElement('script');s.src='/remote/qrcode.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
  function paintCard(){if(!card)return;var p=card.querySelector('.rmSt');p.textContent=fails>1?'Can’t reach the remote service. Trying again.':seen?'Your phone is connected.':'Waiting for your phone.';p.classList.toggle('ok',seen&&fails<2)}
  async function open(){
    if(!card){card=document.createElement('dialog');card.id='sabrRemote';card.setAttribute('aria-labelledby','rmH');
      card.innerHTML='<div class="rmTop"><h2 id="rmH">Phone remote</h2><button type="button" class="rmX" aria-label="Close">Close</button></div>'+
        '<div class="rmGrid"><div class="rmQr"></div><div><p>Scan this with your phone’s camera. Play, lift the needle and flip the record from where you’re sitting.</p><p class="rmSt" role="status"></p>'+
        '<p class="rmS">Or open <b>'+location.host+'/remote</b> and type</p><p class="rmC"></p><button type="button" class="rmNew">Disconnect all phones</button></div></div>'+
        '<form class="rmW"><label for="rmWi">Using the SABR widget? Type the code it shows.</label><div><input id="rmWi" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="16" placeholder="0000 0000 0000"><button>Link widget</button></div></form>';
      document.body.appendChild(card);
      card.addEventListener('click',function(e){if(e.target===card)card.close()});card.querySelector('.rmX').onclick=function(){card.close()};
      /* the shelf's and deck's own keys stay quiet while you type a code */
      card.addEventListener('keydown',function(e){e.stopPropagation()});
      card.querySelector('.rmNew').onclick=function(){post({state:{mode:'off'}}).catch(function(){});stop();put('sabr:room',null);put('sabr:paired',null);seen=false;fails=0;fill();start();toast('Phones and widgets are disconnected. This is a new code.')};
      card.querySelector('form').onsubmit=async function(e){e.preventDefault();var i=card.querySelector('#rmWi'),c=norm(i.value);if(c.length!==12)return toast('The widget’s code has 12 characters.');
        try{var r=await post({link:c});if(!r.ok)throw 0;put('sabr:paired','1');i.value='';toast('Widget linked. Tap Refresh on it.')}catch(x){toast('Couldn’t link the widget. Check the code and your connection, then try again.')}}}
    try{await lib()}catch(e){return toast('Couldn’t load the QR code. Check your connection.')}
    fill();start();paintCard();if(!card.open)card.showModal()}
  function fill(){card.querySelector('.rmQr').innerHTML=qr(link());card.querySelector('.rmC').textContent=show(code());paintCard()}
  window.sabrRemote=open;

  /* ---- ways in: the sidebar, and the player's Settings ---- */
  var L=document.querySelector('.rLinks');if(L){var a=document.createElement('button');a.type='button';a.textContent='Remote';a.onclick=function(e){e.stopPropagation();open()};L.appendChild(a)}
  var fr=document.getElementById('finRow');if(fr){var d=document.createElement('div');d.className='spSeg rmRow';d.innerHTML='<span>Phone remote</span><button type="button" class="btn">Connect</button>';d.querySelector('button').onclick=function(e){e.stopPropagation();open()};fr.after(d)}
})();
