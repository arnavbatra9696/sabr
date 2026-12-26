/* SABR's phone remote. Shows what the deck reports and sends taps; it holds no Spotify login and plays no music itself. */
(function(){
  var $=function(i){return document.getElementById(i)},room='',s=null,off=0,ac=null,want=null,wantT=0,fails=0,segKey='',heard=0;
  function norm(t){return String(t).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'')}
  function keep(c){room=c;try{localStorage.setItem('sabr:remote',c)}catch(e){}
    /* the code stays in the address, so a Home Screen icon made from this page opens already paired */
    history.replaceState(null,'',location.pathname+'#'+c)}
  function post(b){return fetch('/api/remote',{method:'POST',headers:{'Content-Type':'application/json','x-room':room,'x-as':'phone'},body:JSON.stringify(b)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error);return j})})}
  function msg(h,p,o){o=o||{};$('deck').hidden=true;$('msg').hidden=false;$('mH').textContent=h;$('mP').textContent=p;$('pair').hidden=!o.pair;$('retry').hidden=!o.retry}
  function text(i,t){var e=$(i);if(e.textContent!==t)e.textContent=t}
  function away(){s=null;lockPaint('off');text('net','Not connected');msg('SABR isn’t open','Open SABR on your computer and put a record on. This remote picks it up by itself.',{retry:true})}

  function paint(){
    if(!s)return;var m=want||s.mode;
    if(m!=='off')lockPaint(m);
    if(m==='off')return away();
    text('net',fails?'Reconnecting':'');
    if(m==='none')return msg('No record on','Pick one on your computer and it shows up here.');
    $('msg').hidden=true;$('deck').hidden=false;
    if($('cover').getAttribute('src')!==s.cover){if(s.cover){$('cover').src=s.cover;$('cover').hidden=false}else $('cover').hidden=true}
    $('art').setAttribute('aria-label',(s.album||'A record')+' on the turntable');
    var AB='AB'[s.side]||'A',two=s.sides>1;
    var say=/^(done|flip|turning)$/.test(m);
    text('title',m==='done'?'That’s the record':say?'Side '+AB+' is done':s.album||s.title);
    text('song',m==='done'?'Pick the next one on your computer.':m==='flip'?'Flip '+s.album+' to keep going.':say?s.album:s.title);text('who',say?'':s.artist);$('time').style.visibility=say?'hidden':'';
    var k=s.segs.join()+'|'+all().join();if(k!==segKey){segKey=k;$('bar').querySelectorAll('u').forEach(function(u){u.remove()});
      var a=0,T=sum(all());all().forEach(function(d,i){if(i){var u=document.createElement('u');u.style.left=(a/T*100).toFixed(2)+'%';$('bar').appendChild(u)}a+=d});rings()}
    var pl=m==='playing'||m==='lowering',b=$('play');b.disabled=!/^(playing|stopped|lifted|lowering)$/.test(m);b.className=(b.disabled?'':'on')+(pl?' alt':'');b.setAttribute('aria-label',pl?'Pause':'Play');
    var up=m==='lifted',r=$('arm');r.className=up?'alt':'';r.disabled=b.disabled;text('armT',up?'Drop':'Lift');r.setAttribute('aria-label',up?'Drop needle':'Lift needle');
    $('flip').disabled=m!=='flip';$('flip').className=m==='flip'?'on':'';$('flip').setAttribute('aria-label',two&&s.side===0?'Flip to side B':'Flip');
    volPaint();clock()}
  /* every track on the album; a deck still open from before this was sent has only the side */
  function all(){return s.all&&s.all.length?s.all:s.segs}
  function sum(l){return l.reduce(function(a,b){return a+b},0)||1}
  function hms(t){t=Math.max(0,Math.round(t));var h=Math.floor(t/3600),m=Math.floor(t%3600/60),r=('0'+t%60).slice(-2);return h?h+':'+('0'+m).slice(-2)+':'+r:m+':'+r}
  function songAt(){var run=s.mode==='playing'&&want!=='stopped'&&want!=='lifted';return Math.min(s.dur,s.pos+(run?(Date.now()+off-s.at)/1000:0))}
  function clock(){if(!s||$('deck').hidden)return;var p=songAt(),x=s.before+p,T=sum(all()),at=s.mode==='done'?T:Math.min(T,(all()===s.all?s.start||0:0)+x);
    $('fill').style.width=(at/T*100).toFixed(2)+'%';text('now',hms(at));text('all',hms(T));
    /* the next flip is where this side ends; the last side has none, and an older deck doesn't say where the side starts */
    var fp=all()===s.all&&s.side<s.sides-1&&s.mode!=='done'?(s.start||0)+sum(s.segs):0,pc=(fp/T*100).toFixed(2)+'%';$('fp').hidden=$('fl').hidden=!fp;
    if(fp){$('fp').style.left=pc;$('fl').style.left='clamp(6.6em,'+pc+',100% - 6.6em)';text('fl','Flip in '+hms(fp-at))}}
  setInterval(clock,500);

  /* the record: SABR's own, with the same radii as the deck (site/index.html, "turntable geometry") */
  var OUT=322,IN=130,PS=.95,ang=0,rim=0,spd=0,lastF=0,turnT=0,calm=matchMedia('(prefers-reduced-motion: reduce)');
  function rAt(f){return OUT-(OUT-IN)*f}
  function rings(){var t=s.segs.reduce(function(a,b){return a+b},0)||1,a=0;$('gaps').innerHTML=s.segs.slice(0,-1).map(function(d){a+=d;var r=rAt(a/t)*PS;return '<circle r="'+r+'"/><circle class="lit" r="'+(r+2)+'"/>'}).join('')}
  /* 33 1/3 turns a minute, with the platter's own run-up and run-down; the record turns over once when the side does */
  function spin(t){requestAnimationFrame(spin);var dt=Math.min(.1,(t-lastF)/1000||0);lastF=t;if(!s||$('deck').hidden)return;var m=want||s.mode,on=/^(playing|lifted|lowering|flip)$/.test(m);
    spd+=((on?200:0)-spd)*Math.min(1,dt*(on?2.6:1.8));if(!calm.matches&&spd>.2){ang=(ang+spd*dt)%360;$('lab').style.transform=$('vinyl').style.transform='rotate('+ang.toFixed(2)+'deg)';
      /* the rim's dots are 2.2 degrees apart: at full speed a 60 Hz screen moves them more than half a gap a frame and they seem to run backwards, so they drift forward slower, as under a deck's strobe light */
      rim=(rim+spd*dt*.17)%360;$('plate').style.transform='rotate('+rim.toFixed(2)+'deg)'}
    if(m==='turning'){if(!turnT)turnT=t}else if(turnT&&t-turnT>2600)turnT=0;
    var k=turnT&&!calm.matches?Math.min(1,(t-turnT)/2600):0,e=k*k*(3-2*k),h=Math.sin(Math.PI*k);
    $('rec').style.zIndex=k&&k<1?2:'';$('rec').style.transform=k&&k<1?'translateZ(calc(var(--u)*'+(230*h).toFixed(1)+')) rotateX('+(180*e).toFixed(2)+'deg)'+(e>.5?' rotateX(180deg)':''):''}
  requestAnimationFrame(spin);

  /* a tap shows at once; the deck's own report replaces it, and if none comes the real state returns */
  function tap(cmd,to){if(navigator.vibrate)navigator.vibrate(8);want=to;clearTimeout(wantT);var h=heard;wantT=setTimeout(function(){want=null;heard===h?away():paint()},4500);paint();
    post({cmd:cmd}).then(function(r){if(!r.on){want=null;away()}}).catch(function(){want=null;paint();$('say').textContent='That didn’t go through. Try again.';text('net','Didn’t go through')})}
  $('play').onclick=function(){var p=s&&s.mode==='playing';tap(p?'pause':'play',p?'stopped':s.mode==='lifted'?'lowering':'playing')};
  $('arm').onclick=function(){var up=s&&s.mode==='lifted';tap(up?'lower':'lift',up?'lowering':'lifted')};
  $('flip').onclick=function(){tap('flip','turning')};

  /* volume: follows the finger at once and tells the deck at most every 400 ms, then once more where it stopped. The deck's own changes move it too, except while it is being held */
  var V=$('v'),lv=null,held=false,sentAt=0,sendT=0,freeT=0;
  function volPaint(){var has=s&&typeof s.vol==='number';$('vol').className=has?'':'old';if(!has)return;var x=lv==null?s.vol:lv;V.value=x;V.style.setProperty('--v',x/100);V.setAttribute('aria-valuetext',x+'%')}
  function volSend(){clearTimeout(sendT);sendT=0;sentAt=Date.now();post({cmd:'vol',v:lv}).catch(function(){})}
  function volSet(x){x=Math.max(0,Math.min(100,Math.round(x)));clearTimeout(freeT);if(!held)freeT=setTimeout(volFree,2500);if(x===lv)return;lv=x;volPaint();if(!sendT)sendT=setTimeout(volSend,Math.max(0,400-(Date.now()-sentAt)))}
  function volFree(){if(held)return;lv=null;volPaint()}
  function volAt(e){var r=V.getBoundingClientRect();volSet((e.clientX-r.left-11)/(r.width-22)*100)}
  V.addEventListener('pointerdown',function(e){if(e.button)return;held=true;try{V.setPointerCapture(e.pointerId)}catch(x){}volAt(e)});
  V.addEventListener('pointermove',function(e){if(held)volAt(e)});
  ['pointerup','pointercancel'].forEach(function(t){V.addEventListener(t,function(){if(!held)return;held=false;clearTimeout(freeT);freeT=setTimeout(volFree,2500)})});
  /* iOS only drags a slider from its knob; this one is dragged by the handlers above, from anywhere on it */
  V.addEventListener('touchstart',function(e){e.preventDefault()},{passive:false});
  V.addEventListener('mousedown',function(e){e.preventDefault();V.focus({preventScroll:true})});
  V.addEventListener('input',function(){volSet(+V.value)});

  /* Lock Screen and Dynamic Island. iOS gives those controls only to a page that is making sound, so while the switch is on this plays a silent minute on a loop.
     iOS draws its play/pause icon from that sound, not from playbackState, so the silence has to stop and start with the deck. It also keeps the page awake; paused for long, iOS puts the page to sleep.
     Off every time the page opens: starting it stops whatever else the phone is playing */
  var MS=navigator.mediaSession,lock=false,au=null,sound=false,lKey='',lPos=null,skipOn=null;
  function silence(){var r=8000,n=r*60,b=new Uint8Array(44+n).fill(128),v=new DataView(b.buffer),w=function(o,t){for(var i=0;i<t.length;i++)b[o+i]=t.charCodeAt(i)};
    w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,r,true);v.setUint32(28,r,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))}
  function lockUI(){$('sw').setAttribute('aria-checked',lock);$('lk').className=lock?'up':'';$('lk').setAttribute('aria-label','Lock Screen controls, '+(lock?'on':'off'))}
  function lockPlay(){if(!au.paused)return;au.play().catch(function(e){if(e.name!=='AbortError'&&lock)lockOff('Your phone didn’t allow it. Try the switch again.')})}
  function lockOn(){if(!au){au=new Audio(silence());au.loop=true;
      /* a stop this page didn't ask for: a call, or another app started playing. Let it have the sound */
      au.addEventListener('pause',function(){if(lock&&sound&&au.paused)lockOff('Off, because something else started playing.')})}
    lock=true;sound=true;lKey='';lPos=null;try{navigator.audioSession.type='playback'}catch(e){}
    MS.setActionHandler('play',function(){var m=want||(s&&s.mode);if(m==='stopped'||m==='lifted'){sound=true;lockPlay();$('play').onclick()}});
    MS.setActionHandler('pause',function(){if((want||(s&&s.mode))==='playing')$('play').onclick()});
    skipOn=null;
    /* the tap has to start the sound itself, or iOS refuses; then it follows the deck */
    au.play().then(function(){if(lock)lockPaint(s?want||s.mode:'off')}).catch(function(e){if(e.name!=='AbortError'&&lock)lockOff('Your phone didn’t allow it. Try the switch again.')});
    text('swP',SWP);lockUI()}
  function lockOff(why){lock=sound=false;au.pause();['play','pause','nexttrack'].forEach(function(k){MS.setActionHandler(k,null)});MS.metadata=null;MS.playbackState='none';try{MS.setPositionState();navigator.audioSession.type='auto'}catch(e){}
    text('swP',why||SWP);lockUI();if(document.hidden){if(ac)ac.abort();ac=null}else fresh()}
  /* no skipping: iOS greys out every button without a handler, so back, the 15 second jumps and dragging the time bar never get one, and forward has one only while a side is waiting to be flipped */
  function skipSet(on){if(on===skipOn)return;skipOn=on;MS.setActionHandler('nexttrack',on?function(){if((want||(s&&s.mode))==='flip')$('flip').onclick()}:null)}
  function lockPaint(m){if(!lock)return;skipSet(m==='flip');
    var due=m==='flip'||m==='turning',AB=s&&'AB'[s.side]||'A',t=!s||m==='none'?['SABR','No record on','']:m==='done'?['That’s the record',s.artist,s.album]:m==='flip'?['Side '+AB+' is done','Skip to flip the record',s.album]:[s.title||s.album,s.artist,s.album];
    var k=t.join('|')+(s&&s.cover);if(k!==lKey){lKey=k;MS.metadata=new MediaMetadata({title:t[0]||'',artist:t[1]||'',album:t[2]||'',artwork:s&&s.cover?[{src:s.cover,sizes:'640x640'}]:[]})}
    var on=due||m==='playing'||m==='lowering';if(on!==sound||on===au.paused){sound=on;if(on)lockPlay();else au.pause();lPos=null}MS.playbackState=on?'playing':'paused';
    /* only when it has moved from where the phone already thinks it is: a new song, a pause, a lifted needle */
    if(s&&s.dur>0&&MS.setPositionState){var p=due||m==='done'?s.dur:Math.max(0,songAt()),n=Date.now(),g=lPos&&lPos.k===k&&lPos.d===s.dur?lPos.p+(on&&!due?(n-lPos.n)/1000:0):-9;if(Math.abs(g-p)>1.5){lPos={k:k,d:s.dur,p:p,n:n};try{MS.setPositionState({duration:s.dur,playbackRate:1,position:Math.min(s.dur,p)})}catch(e){}}}}
  var SWP=$('swP').textContent,sheet=$('sheet');
  if(MS&&window.MediaMetadata&&sheet.showModal){$('lk').hidden=false;lockUI();
    $('lk').onclick=function(){sheet.showModal()};$('ok').onclick=function(){sheet.close()};$('sw').onclick=function(){lock?lockOff():lockOn()};
    sheet.addEventListener('click',function(e){if(e.target===sheet){var r=sheet.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)sheet.close()}})}

  function hello(){var h=heard;return post({cmd:'hello'}).then(function(r){off=r.now-Date.now();if(!r.on)return away();
    /* a computer that just went away can still look connected to the relay for a few minutes; only SABR's own answer counts */
    setTimeout(function(){if(heard===h&&!document.hidden)away()},4000)}).catch(function(e){if(!s)msg('Can’t connect',e.message&&!/fetch|load/i.test(e.message)?e.message:'Check this phone’s internet connection.',{retry:true})})}
  async function listen(c){
    while(!c.signal.aborted){
      try{var r=await fetch('/api/remote',{headers:{'x-room':room,'x-as':'phone'},signal:c.signal,cache:'no-store'});if(!r.ok)throw new Error(r.status);
        var rd=r.body.getReader(),d=new TextDecoder(),b='';
        for(;;){var x=await rd.read();if(x.done)break;b+=d.decode(x.value,{stream:true});var i;while((i=b.indexOf('\n\n'))>=0){var e=b.slice(0,i);b=b.slice(i+2);
          if(e.indexOf('event: ready')===0){fails=0;hello()}
          else if(e.indexOf('data: ')===0){var n=JSON.parse(e.slice(6)),was=s&&s.mode;s=n;heard++;want=null;paint();if(was!==n.mode)$('say').textContent={playing:'Playing',stopped:'Paused',lifted:'Needle up',flip:'Time to flip',done:'Record finished'}[n.mode]||''}}}
      }catch(e){if(c.signal.aborted)return;fails++;if(s)text('net','Reconnecting');else if(fails===1)hello();await new Promise(function(r){setTimeout(r,Math.min(15000,1200*fails))})}}}
  /* the line is open only while the remote is on screen, or on the Lock Screen */
  function start(){if(ac)ac.abort();if(!room||(document.hidden&&!lock))return;ac=new AbortController();listen(ac)}
  document.addEventListener('visibilitychange',function(){if(document.hidden){if(lock)return;if(ac)ac.abort();ac=null}else{start();fresh()}});
  /* a Home Screen page is resumed, not reloaded, so an old copy could stay for days: on coming back, reload if the site has a newer one */
  var ver='';
  function stamp(){return Promise.all(['/remote','/remote/app.js'].map(function(u){return fetch(u,{method:'HEAD',cache:'no-store'}).then(function(r){return r.ok?r.headers.get('etag')||'':Promise.reject()})})).then(function(l){return l.join()})}
  /* a reload would switch the Lock Screen off, so it waits until that is off */
  function fresh(){stamp().then(function(v){if(ver&&v!==ver){if(lock)return;location.reload()}ver=v}).catch(function(){})}
  fresh();
  $('retry').onclick=function(){msg('Connecting','Finding your record player.');hello()};
  $('pair').onsubmit=function(e){e.preventDefault();var c=norm($('code').value);if(c.length!==12){$('mP').textContent='The code has 12 characters. It’s on the Phone remote card in SABR.';return}keep(c);msg('Connecting','Finding your record player.');start()};
  function boot(){var h=norm(location.hash),c=h.length===12?h:'';if(!c)try{c=localStorage.getItem('sabr:remote')||''}catch(e){}
    if(c){keep(c);start()}else msg('Connect to SABR','On your computer, open SABR and choose Remote in the sidebar, or Phone remote in the player’s settings. Scan the code there, or type it here.',{pair:true})}
  addEventListener('hashchange',function(){var h=norm(location.hash);if(h.length===12&&h!==room)boot()});
  boot();
})();
