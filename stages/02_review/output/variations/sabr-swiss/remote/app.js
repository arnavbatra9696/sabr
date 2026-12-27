/* SABR's phone remote. Shows what the deck reports and sends taps; it holds no Spotify login and plays no music itself. */
(function(){
  var $=function(i){return document.getElementById(i)},room='',s=null,off=0,ac=null,want=null,wantT=0,fails=0,segKey='',heard=0;
  function norm(t){return String(t).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'')}
  function keep(c){room=c;try{localStorage.setItem('sabr:remote',c)}catch(e){}
    /* the code stays in the address, so a Home Screen icon made from this page opens already paired */
    history.replaceState(null,'',location.pathname+'#'+c)}
  function post(b){return fetch('/api/remote',{method:'POST',headers:{'Content-Type':'application/json','x-room':room,'x-as':'phone'},body:JSON.stringify(b)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error);return j})})}
  function msg(h,p,o){o=o||{};cv=false;karPaint('');$('none').hidden=$('crate').hidden=true;$('deck').hidden=true;$('msg').hidden=false;$('mH').textContent=h;$('mP').textContent=p;$('pair').hidden=!o.pair;$('retry').hidden=!o.retry;$('go').hidden=!o.browse}
  function text(i,t){var e=$(i);if(e.textContent!==t)e.textContent=t}
  function away(){s=null;$('hi').hidden=true;if(!met())hiSeen=false;lockPaint('off');pickEnd();if($('box').open)$('box').close();if($('alb').open)$('alb').close();text('net','Not connected');msg('SABR isn’t open','Open SABR on your computer. This remote picks it up by itself.',{retry:true})}

  function paint(){
    if(!s)return;var m=want||s.mode;
    if(m!=='off'&&m!=='putting')lockPaint(m);
    if(m==='off')return away();
    text('net',fails?'Reconnecting':'');
    if(cv){text('net',fails?'Reconnecting':m==='flip'?'Side '+('AB'[s.side]||'A')+' is done':'');karPaint('');return crateMark()}
    if(m==='none')return empty();
    $('msg').hidden=$('none').hidden=true;$('crate').hidden=true;$('deck').hidden=false;document.body.dataset.m=m;
    if($('cover').getAttribute('src')!==s.cover){if(s.cover){$('cover').src=s.cover;$('cover').hidden=false}else $('cover').hidden=true}
    $('art').setAttribute('aria-label',(s.album||'A record')+' on the turntable');
    var AB='AB'[s.side]||'A',two=s.sides>1;
    var say=/^(done|flip|turning)$/.test(m);
    var t0=$('title').textContent;text('title',m==='done'?'That’s the record':say?'Side '+AB+' is done':s.album||s.title);if($('title').textContent!==t0)fit('title');
    text('song',m==='putting'?'Putting it on':m==='done'?'Pick the next one from your crates.':m==='flip'?'Flip '+s.album+' to keep going.':say?s.album:s.title);text('who',say?'':s.artist);$('time').style.visibility=say||m==='putting'?'hidden':'';
    var k=s.segs.join()+'|'+all().join();if(k!==segKey){segKey=k;$('bar').querySelectorAll('u').forEach(function(u){u.remove()});
      var a=0,T=sum(all());all().forEach(function(d,i){if(i){var u=document.createElement('u');u.style.left=(a/T*100).toFixed(2)+'%';$('bar').appendChild(u)}a+=d});rings()}
    var pl=m==='playing'||m==='lowering',b=$('play');b.disabled=!/^(playing|stopped|lifted|lowering)$/.test(m);b.className=(b.disabled?'':'on')+(pl?' alt':'');b.setAttribute('aria-label',pl?'Pause':'Play');
    $('flip').disabled=m!=='flip';$('flip').className=m==='flip'?'on':'';$('flip').setAttribute('aria-label',two&&s.side===0?'Flip to side B':'Flip');
    volPaint();clock();karPaint(m)}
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
  var OUT=322,IN=130,PS=.95,ang=0,rim=0,spd=0,lastF=0,turnT=0,calm=matchMedia('(prefers-reduced-motion: reduce)'),cv=false;
  function rAt(f){return OUT-(OUT-IN)*f}
  function rings(){var t=s.segs.reduce(function(a,b){return a+b},0)||1,a=0;$('gaps').innerHTML=s.segs.slice(0,-1).map(function(d){a+=d;var r=rAt(a/t)*PS;return '<circle r="'+r+'"/><circle class="lit" r="'+(r+2)+'"/>'}).join('')}
  /* 33 1/3 turns a minute, with the platter's own run-up and run-down; the record turns over once when the side does */
  function spin(t){requestAnimationFrame(spin);var dt=Math.min(.1,(t-lastF)/1000||0);lastF=t;if(!s||($('deck').hidden&&!sav))return;var m=want||s.mode,on=/^(playing|lifted|lowering|flip|putting)$/.test(m);
    spd+=((on?200:0)-spd)*Math.min(1,dt*(on?2.6:1.8));if(!calm.matches&&spd>.2){ang=(ang+spd*dt)%360;$('lab').style.transform=$('vinyl').style.transform='rotate('+ang.toFixed(2)+'deg)';
      /* the rim's dots are 2.2 degrees apart: at full speed a 60 Hz screen moves them more than half a gap a frame and they seem to run backwards, so they drift forward slower, as under a deck's strobe light */
      rim=(rim+spd*dt*.17)%360;$('plate').style.transform='rotate('+rim.toFixed(2)+'deg)';if(sav)savTurn()}
    if(m==='turning'){if(!turnT)turnT=t}else if(turnT&&t-turnT>2600)turnT=0;
    var k=turnT&&!calm.matches?Math.min(1,(t-turnT)/2600):0,e=k*k*(3-2*k),h=Math.sin(Math.PI*k);
    $('rec').style.zIndex=k&&k<1?2:'';$('rec').style.transform=k&&k<1?'translateZ(calc(var(--u)*'+(230*h).toFixed(1)+')) rotateX('+(180*e).toFixed(2)+'deg)'+(e>.5?' rotateX(180deg)':''):''}
  requestAnimationFrame(spin);

  /* a tap shows at once; the deck's own report replaces it, and if none comes the real state returns */
  function tap(cmd,to){if(navigator.vibrate)navigator.vibrate(8);want=to;clearTimeout(wantT);var h=heard;wantT=setTimeout(function(){want=null;heard===h?away():paint()},4500);paint();
    post({cmd:cmd}).then(function(r){if(!r.on){want=null;away()}}).catch(function(){want=null;paint();$('say').textContent='That didn’t go through. Try again.';text('net','Didn’t go through')})}
  $('play').onclick=function(){var p=s&&s.mode==='playing';tap(p?'pause':'play',p?'stopped':s.mode==='lifted'?'lowering':'playing')};
  $('flip').onclick=function(){tap('flip','turning')};

  /* karaoke. The button lights up only once the words to the song that's on have been found, and a song without any gives the record back. Off while a side waits to be flipped, so the record is back when you need it; the demo plays 30 second clips, so it has none */
  /* kar: true, opened by hand; false, sent away by hand, which is remembered; null, neither: then words that are timed well come up by themselves once the song plays, and other words wait behind the button */
  var kar=null;try{if(localStorage.getItem('sabr:kar')==='0')kar=false}catch(e){}
  function karUp(){return 'kar' in document.body.dataset}
  function karPaint(m){var ok=s&&s.lyr!=='off'&&!!s.title&&/^(playing|stopped|lifted|lowering)$/.test(m),got=ok?karaoke.look(s,paint):null,up=karUp(),good=got===true&&karaoke.good(s),
      can=got===true||(got===undefined&&(kar||up)),show=can&&!cv&&(kar===true||(kar===null&&((good&&(up||m==='playing'))||(got===undefined&&up))));
    $('ly').disabled=!can;text('lyT',got===false?'No lyrics':'Lyrics');$('ly').className=show?'up':good?'good':'';$('ly').setAttribute('aria-pressed',!!show);
    if(show)document.body.dataset.kar='';else delete document.body.dataset.kar;karaoke.set(show,function(){return s},songAt,kar===true);glow.set(show||sav,s&&s.cover,function(){return s&&s.mode==='playing'});if(show&&!up)bareNew=true;bareTick()}
  /* ---- karaoke alone on the screen: no controls while it plays. They come back with a tap, or when it stops, and leave five seconds after the last touch ---- */
  var bareNew=false,tapT=0,kwT=0,khT=0,khN=0,dn=null;
  function isBare(){return 'bare' in document.body.dataset}
  function bareMay(){return karUp()&&!sav&&s&&(want||s.mode)==='playing'&&!TT&&!sheet.open&&!$('box').open&&!$('alb').open&&$('hi').hidden&&!$('splash')}
  function stage(){var d=$('deck').getBoundingClientRect(),a=$('art'),w=a.offsetWidth,W=innerWidth,H=innerHeight,low=W>H&&H<=520,top=low?46:document.querySelector('header>svg').getBoundingClientRect().bottom+20,
      z=Math.min(W-44,H-top-(low?14:24),w*1.25),y=Math.max(H/2,top+z/2),q=$('deck').style;
    q.setProperty('--mx',(W/2-d.left-a.offsetLeft-w/2).toFixed(1)+'px');q.setProperty('--my',(y-d.top-a.offsetTop-w/2).toFixed(1)+'px');q.setProperty('--ms',(z/w).toFixed(4));
    /* the words may run past the record, to the same side margins as everything else, clear of the island */
    var m=W>H?Math.max(32,parseFloat(getComputedStyle($('kh')).right)||0):20;q.setProperty('--kw',Math.min(W-2*m,1100)+'px')}
  function bare(v){if(v===isBare())return;if(v){stage();document.body.dataset.bare='';if(khN<2){khN++;clearTimeout(khT);khT=setTimeout(function(){if(isBare()){$('kh').className='up';khT=setTimeout(function(){$('kh').className=''},3500)}},900)}}else{delete document.body.dataset.bare;clearTimeout(khT);$('kh').className=''}}
  function bareTick(){if(!bareMay()){if(!karUp())bareNew=false;return bare(false)}if(isBare())return stage(); /* measured again each time, so a turn of the phone that settles late still ends up centred */if(bareNew||Date.now()-tapT>5000){bareNew=false;bare(true)}}
  /* the tap that brings the controls back must not also press the one that appears under it */
  function bareTap(){tapT=Date.now();if(!isBare())return;bare(false);document.body.dataset.kw='';clearTimeout(kwT);kwT=setTimeout(function(){delete document.body.dataset.kw},400)}
  addEventListener('pointerdown',function(e){dn={x:e.clientX,y:e.clientY};if(!isBare())tapT=Date.now()},true);
  addEventListener('pointerup',function(e){if(dn&&Math.hypot(e.clientX-dn.x,e.clientY-dn.y)<12)bareTap();else tapT=Date.now();dn=null},true);
  ['keydown','focusin','input'].forEach(function(k){addEventListener(k,function(){if(!sav)bareTap()},true)});
  addEventListener('resize',function(){if(isBare())stage()});setInterval(bareTick,300);
  $('ly').onclick=function(){kar=!karUp();try{kar?localStorage.removeItem('sabr:kar'):localStorage.setItem('sabr:kar','0')}catch(e){}if(navigator.vibrate)navigator.vibrate(8);paint()};

  /* volume: follows the finger at once and tells the deck at most every 400 ms, then once more where it stopped. The deck's own changes move it too, except while it is being held */
  var V=$('v'),lv=null,held=false,sentAt=0,sendT=0,freeT=0;
  function volPaint(){var has=s&&typeof s.vol==='number';$('vol').className=has?'':'old';if(!has)return;var x=lv==null?s.vol:lv;V.value=x;V.style.setProperty('--v',x/100);V.setAttribute('aria-valuetext',x+'%')}
  function volSend(){clearTimeout(sendT);sendT=0;sentAt=Date.now();post({cmd:'vol',v:lv}).catch(function(){})}
  function volSet(x){x=Math.max(0,Math.min(100,Math.round(x)));clearTimeout(freeT);if(!held)freeT=setTimeout(volFree,2500);if(x===lv)return;lv=x;volPaint();if(!sendT)sendT=setTimeout(volSend,Math.max(0,400-(Date.now()-sentAt)))}
  function volFree(){if(held)return;lv=null;volPaint()}
  function volAt(e){var r=V.getBoundingClientRect();volSet((e.clientX-r.left-8)/(r.width-16)*100)}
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
  function lockUI(){$('sw').setAttribute('aria-checked',lock);$('lk').className=lock?'up':'';$('lk').setAttribute('aria-label','Lock Screen controls, '+(lock?'on':'off')+', screensaver and light or dark')}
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
    $('lk').onclick=function(){sheet.showModal();sheet.focus()};$('ok').onclick=function(){sheet.close()};$('sw').onclick=function(){lock?lockOff():lockOn()};
}
  [sheet,$('alb')].forEach(function(d){d.addEventListener('click',function(e){if(e.target!==d)return;var r=d.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)d.close()})});

  /* ---- the crates. The computer says which records are in them; names, covers and lengths come from the same file its demo uses, so none of this asks Spotify for anything but sleeve pictures ---- */
  var DB=null,L=null,Lre='',parts={},Lat=0,Lt=0,tab='',pick=null,pickT=0,chosen=null;
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function fold(t){return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’.]/g,'')}
  function small(u){return u.replace('ab67616d0000b273','ab67616d00001e02')} /* Spotify's 300 px sleeve instead of the 640 */
  function rec(r){var id=typeof r==='string'?r:r[0],d=DB[id];return d?{id:id,y:(d.date||'').slice(0,4),n:d.name,a:d.artist,c:d.cover||'',k:d.t.length,s:d.t.reduce(function(x,t){return x+t[2]/1000},0)}:typeof r==='string'?null:{id:id,n:r[1],a:r[2],c:r[3]}}
  function note(t){$('bN').textContent=t||'';$('bN').hidden=!t}
  /* on a phone the title is large and has one line: a long one steps down before it is cut */
  function fit(id){var e=$(id),z;e.style.fontSize='';if(!matchMedia('(orientation:landscape) and (max-height:520px),(orientation:portrait)').matches)return;z=parseFloat(getComputedStyle(e).fontSize);while(z>24&&e.scrollWidth>e.clientWidth+1)e.style.fontSize=(z-=2)+'px'}
  addEventListener('resize',function(){fit('title');fit('cT')});
  function browse(){if(!s)return;if(s.can===false){text('net','Reload SABR on your computer to browse');return}cv=true;nErr='';$('msg').hidden=$('none').hidden=$('deck').hidden=true;$('crate').hidden=false;$('cr').setAttribute('aria-label','Back');P=C=0;V0=0;
    if(L)load(home(),true);else{cards();text('cT','Getting your crates');text('cA','');text('cM','')}paint();if(!L||Date.now()-Lat>6e4)ask()}
  function shut(){cv=false;$('cr').setAttribute('aria-label','Browse your crates');$('crate').hidden=true;paint()}
  function ask(){clearTimeout(Lt);parts={};Lre='';
    Lt=setTimeout(function(){if(!L&&cv)text('cT','Crates didn’t load'),text('cA','Reload SABR on your computer, then open this again.')},9000);
    Promise.all([DB||fetch('/assets/demo.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){DB=j.albums}),post({cmd:'crates'})]).then(function(r){if(!r[1].on)return away();Lre=r[1].id;listDone()}).catch(function(){clearTimeout(Lt);if(!L&&cv)text('cT','Crates didn’t load'),text('cA','Couldn’t get your crates. Check this phone’s internet connection.')})}
  /* parts can arrive before the reply that says which request they answer */
  function listIn(l){var p=parts[l.re]||(parts[l.re]=[]);p[l.i]=l;listDone()}
  function listDone(){var p=parts[Lre];if(!DB||!p)return;var of=p.find(Boolean).of;for(var i=0;i<of;i++)if(!p[i])return;clearTimeout(Lt);
    var o=[];p.forEach(function(x){if(!x.k)return;var c=o.find(function(y){return y.k===x.k});if(!c)o.push(c={k:x.k,t:x.t==='Your Crate'?'Yours':x.t.replace(/ Crate$/,''),r:[]});c.r=c.r.concat(x.rows.map(rec).filter(Boolean))});
    var same=L&&JSON.stringify(L)===JSON.stringify(o);L=o;Lat=Date.now();parts={};if(!same&&cv)load(home(),true);if(!$('none').hidden)empty()}
  /* ---- no record on: an empty platter, four sleeves to put on with one tap, the crates, or a record chosen for you. The records you had on last come first, then one from each crate in turn ---- */
  var nErr='',nKey='',nAsk=0;
  function lately(id){var l=[];try{l=JSON.parse(localStorage.getItem('sabr:last')||'[]')}catch(e){}if(id&&l[0]!==id){l=[id].concat(l.filter(function(x){return x!==id})).slice(0,8);try{localStorage.setItem('sabr:last',JSON.stringify(l))}catch(e){}}return l}
  function every(){var o=[],seen={},n=0;(L||[]).forEach(function(c){n=Math.max(n,c.r.length)});for(var i=0;i<n;i++)L.forEach(function(c){var x=c.r[i];if(x&&!seen[x.id]){seen[x.id]=1;o.push(x)}});return o}
  function empty(){karPaint('');$('msg').hidden=$('deck').hidden=$('crate').hidden=true;$('none').hidden=false;
    if(s.can&&!L&&Date.now()-nAsk>12e3){nAsk=Date.now();ask();[9500,12500].forEach(function(t){setTimeout(function(){if(!$('none').hidden&&s)empty()},t)})}
    var A=every(),last=lately(),four=last.map(function(id){return A.find(function(x){return x.id===id})}).filter(Boolean),wait=s.can&&!L&&Date.now()-nAsk<9e3;A.forEach(function(x){if(four.indexOf(x)<0)four.push(x)});four=s.can?four.slice(0,4):[];$('none').toggleAttribute('data-off',!s.can);
    text('nT',nErr?'That didn’t go on':s.can===false?'Nearly there':'No record on');
    text('nA',nErr||(s.can===false?'Log in to SABR on your computer, then pick a record here.':!s.can?'Pick one on your computer and it shows up here.':four.length?'Tap a sleeve to put it on.':wait?'Getting your crates.':L?'Your crates are empty. Add records in SABR on your computer.':'Pick one from your crates.'));
    $('nS').hidden=!(four.length||wait);$('nC').hidden=!s.can||(L&&!A.length);$('nD').disabled=!A.length;
    var k=wait?'wait':four.map(function(x){return x.id}).join();if(k===nKey)return;nKey=k;
    $('nS').innerHTML=wait?'<button disabled aria-hidden="true"></button>'.repeat(4):four.map(function(x){return '<button data-id="'+esc(x.id)+'" aria-label="Put on '+esc(x.n)+' by '+esc(x.a)+'"><img alt="" decoding="async" src="'+esc(small(x.c))+'"></button>'}).join('')}
  /* the record leaves the sleeve (or button) you touched and grows on to the platter */
  function fly(x,el,then){if(calm.matches||!el.animate)return then();var a=el.getBoundingClientRect(),b=$('nArt').getBoundingClientRect(),z=b.width*640/684,q=Math.min(a.width,a.height)*.94,f=document.createElement('div');
    f.id='fly';f.style.width=f.style.height=z+'px';f.innerHTML='<img alt="" src="/remote/deck/spin_black.webp"><div><img alt="" src="'+esc(small(x.c))+'"></div>';document.body.appendChild(f);$('none').className='go';
    var at=function(cx,cy,k){return 'translate('+(cx-z*k/2)+'px,'+(cy-z*k/2)+'px) scale('+k+')'},ax=a.left+a.width/2,ay=a.top+a.height/2,bx=b.left+b.width/2,by=b.top+b.height/2,k=q/z,end=false;
    f.animate([{transform:at(ax,ay,k),opacity:0},{transform:at(ax,ay-q*.35,k*1.06),opacity:1,offset:.22},{transform:at(bx,by,1),opacity:1}],{duration:720,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'});
    setTimeout(function(){if(end)return;end=true;$('none').className='';then();setTimeout(function(){f.remove()},320)},720)}
  /* ---- flicking through. X is where the crate is, in records; T where it is heading; P how far the front record is pulled out of its sleeve; C how far it has got from there to the platter ---- */
  var X=0,V0=0,T=0,P=0,C=0,anim=null,R=[],els={},at={},front=-1,g=null,ct=0,W=1,big=0;
  function onId(){var q=pick?pick.back:s;return q&&q.mode!=='none'&&q.mode!=='done'?q.id:''}
  function buzz(n){if(navigator.vibrate)navigator.vibrate(n)}
  /* open on the record that is on, in whichever crate holds it */
  function home(){var id=onId(),c=[L.find(function(x){return x.k===tab})].concat(L).filter(Boolean),h=c.find(function(x){return x.r.some(function(r){return r.id===id})});return h||c[0]}
  function load(c,open){if(!c)return text('cT','No crates yet');var i=c.r.findIndex(function(r){return r.id===onId()});tab=c.k;R=c.r;front=-1;for(var k in els)els[k].remove();els={};
    T=Math.min(R.length-1,open&&i>=0?i:at[tab]||0);T=Math.max(0,T);X=open?T:T+Math.min(3,R.length-1-T);V0=0;$('cR').max=Math.max(0,R.length-1);
    $('tabs').innerHTML=L.map(function(x){return '<button data-k="'+esc(x.k)+'" aria-pressed="'+(x===c)+'">'+esc(x.t)+'</button>'}).join('');
    size();if(open||SW!==innerWidth)slot();crateMark();if(!R.length){text('cT','Nothing in here yet');text('cA','');text('cM','')}
    /* the record on the platter goes back in its sleeve */
    if(open&&i>=0&&!calm.matches){P=C=1;$('crate').className='in';play(0,null)}else $('crate').className='';cards()}
  var DX=0,DY=0,FN=.3,NX=.84,SW=0;
  function size(){var a=$('cArt'),l=innerWidth>innerHeight;W=(l?a.offsetHeight:a.offsetWidth*.92)||1;FN=l?Math.max(.5,Math.min(.8,(innerWidth/2/W-1.2)/2)):.3;NX=l?1:.84}
  /* where the player keeps its platter, seen from the middle of the sleeves, so a record can fly between the two */
  function slot(){SW=innerWidth;var a=$('cArt').getBoundingClientRect(),d=$('deck').hidden,b;$('crate').hidden=true;$('deck').hidden=false;b=$('art').getBoundingClientRect();$('deck').hidden=d;$('crate').hidden=false;
    DX=b.width?b.left+b.width/2-a.left-a.width/2:0;DY=b.width?b.top+b.height/2-a.top-a.height/2:0}
  function crateMark(){if(!L)return;var i=R.findIndex(function(r){return r.id===onId()}),p=R.length>1?i/(R.length-1)*100:0;$('cP').hidden=$('cL').hidden=i<0;if(i>=0){$('cP').style.left=inset(p);$('cL').style.left='clamp(5.6em,'+p+'%,100% - 5.6em)'}label()}
  function label(){var me=R[front]&&R[front].id===onId(),t=P>=.5&&g?'Let go':me?'On now':'Put it on';text('cGt',t);$('cGo').setAttribute('aria-label',me?'Back to the deck':'Put it on');$('cGo').disabled=!R[front]}
  function face(i){var x=R[i];if(!x)return;if(front>=0&&g)buzz(5);front=i;at[tab]=i;text('cT',x.n);fit('cT');text('cA',x.a);
    var hint=false;try{hint=!localStorage.getItem('sabr:pulled')}catch(e){}
    text('cM',hint?'Pull up to put it on':[x.y,x.k?x.k+(x.k===1?' track':' tracks'):'',x.s?Math.round(x.s/60)+' min':''].filter(Boolean).join(', '));
    text('cI',''+(i+1));text('cO',''+R.length);$('cVc').src=x.c?small(x.c):'';$('cR').value=i;$('cR').setAttribute('aria-valuetext',x.n+', '+x.a);label();
    /* the sharp sleeve only for the one you stop on */
    clearTimeout(big);big=setTimeout(function(){var e=els[i];if(e&&front===i&&x.c){var m=new Image();m.onload=function(){if(els[i]===e)e.firstChild.src=x.c};m.src=x.c}},260)}
  function cards(){var n=R.length,f=Math.max(0,Math.min(n-1,Math.round(X)));if(n&&f!==front)face(f);
    for(var k in els)if(Math.abs(k-X)>4.5){els[k].remove();delete els[k]}
    for(var i=Math.max(0,Math.ceil(X-4));i<=Math.min(n-1,X+4);i++){var e=els[i];
      if(!e){e=els[i]=document.createElement('div');e.className='sl';e.dataset.i=i;var m=new Image();m.alt='';m.draggable=false;m.decoding='async';if(R[i].c)m.src=small(R[i].c);e.appendChild(m);$('st').appendChild(e)}
      var o=i-X,a=Math.max(-1,Math.min(1,o)),me=i===f,y=me?(P*.3+C*.7)*W:0;
      e.style.transform='perspective('+(W*4).toFixed(0)+'px) translate3d('+((a*NX+(o-a)*FN)*W+a*C*W*.5).toFixed(1)+'px,'+y.toFixed(1)+'px,'+(-Math.abs(a)*W*.3).toFixed(1)+'px) rotateY('+(-a*44).toFixed(1)+'deg)';
      e.style.zIndex=100-Math.round(Math.abs(o)*2);e.style.opacity=Math.max(0,1-C*1.5)*(Math.abs(o)>3?4-Math.abs(o):1);e.style.setProperty('--d',Math.min(.86,Math.abs(a)*.62+Math.max(0,Math.abs(o)-1)*.2).toFixed(3))}
    /* the front record: out of sight while you browse, up out of its sleeve as you pull, then on to the platter's exact size and place */
    var z0=Math.min(1,.93*W/($('cV').offsetWidth||W)),z=z0+(1-z0)*C,vy=-W*.42*P*(1-C)+DY*C;ct=ct||0;
    $('cV').style.visibility=n&&P+C>.001?'':'hidden';$('cV').style.transform='translate3d('+(DX*C).toFixed(1)+'px,'+vy.toFixed(1)+'px,0) scale('+z.toFixed(4)+') rotate('+(ang+(P-C)*70).toFixed(1)+'deg)';
    var p=n>1?Math.max(0,Math.min(1,X/(n-1)))*100:0;$('cF').style.width=$('cK').style.left=inset(p)}
  /* the knob stays inside the bar's ends, as the volume's does */
  function inset(p){return 'calc(8px + (100% - 16px)*'+(p/100).toFixed(4)+')'}
  /* pull and landing run on one clock: 0 in the sleeve, 1 pulled out, 2 on the platter */
  function play(to,then){var from=P+C;anim={from:from,to:to,t:0,d:Math.max(.18,Math.abs(to-from)*.3),then:then};
    /* a phone too busy to draw still gets there */
    var me=anim;if(then)setTimeout(function(){if(anim===me){P=Math.min(1,to);C=Math.max(0,to-1);anim=null;then()}},me.d*1000+300)}
  var lf=0;(function run(t){requestAnimationFrame(run);var rt=(t-lf)/1000||0,dt=Math.min(.04,rt);lf=t;if(!cv||!R.length)return;
    if(anim){anim.t+=Math.min(rt,1);/* real time, so a phone that drops frames still lands on time */var k=Math.min(1,anim.t/anim.d),e=1-Math.pow(1-k,3),v=anim.from+(anim.to-anim.from)*e;if(anim.to===2)e=k*k*(3-2*k),v=anim.from+(anim.to-anim.from)*e;P=Math.min(1,v);C=Math.max(0,v-1);if(k===1){var th=anim.then;anim=null;cards();if(th)return th()}}
    if(!g){var w=11,f=T-X;V0+=(f*w*w-2*w*V0)*dt;X+=V0*dt;if(Math.abs(T-X)<.0005&&Math.abs(V0)<.005){X=T;V0=0;if(!anim&&!ct)return;ct=0}else ct=1}
    cards()})(0);
  function go(i,far){i=Math.max(0,Math.min(R.length-1,i));if(Math.abs(i-X)>far)X=i-Math.sign(i-X)*far;T=i;if(calm.matches){X=T;V0=0}ct=1}
  /* one finger does it all: sideways flicks through, up pulls the record out */
  var A=$('cArt');
  A.addEventListener('pointerdown',function(e){if(e.button||g||!R.length||(anim&&anim.to===2))return;size();anim=null;g={id:e.pointerId,x:e.clientX,y:e.clientY,X:X,ax:'',v:0,lx:e.clientX,lt:e.timeStamp,vy:0,ly:e.clientY,moving:Math.abs(V0)>1};V0=0;try{A.setPointerCapture(e.pointerId)}catch(x){}});
  A.addEventListener('pointermove',function(e){if(!g||e.pointerId!==g.id)return;var dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.ax){if(Math.hypot(dx,dy)<8)return;g.ax=-dy>Math.abs(dx)?'y':'x';if(g.ax==='y'){X=T=Math.round(X);cards()}} /* the record under the finger is the one that comes out */
    var dt=Math.max(1,e.timeStamp-g.lt);
    if(g.ax==='x'){var n=g.X-dx/(W*.72),m=R.length-1;X=n<0?n*.3:n>m?m+(n-m)*.3:n;g.v=g.v*.6+-(e.clientX-g.lx)/(W*.72)/dt*400}
    else{var was=P>=.5;P=Math.max(0,Math.min(1,-dy/(W*.62)));if(P>=.5!==was){buzz(12);label()}g.vy=g.vy*.6+(e.clientY-g.ly)/dt*.4}
    g.lx=e.clientX;g.ly=e.clientY;g.lt=e.timeStamp;ct=1});
  function up(e){if(!g||e.pointerId!==g.id)return;var q=g;g=null;ct=1;var idle=e.timeStamp-q.lt>90;
    if(e.type==='pointercancel'){T=Math.max(0,Math.min(R.length-1,Math.round(X)));if(P)play(0);return label()}
    if(q.ax==='x'){var v=idle?0:q.v,n=Math.round(X+v*.16);if(n===Math.round(q.X)&&Math.abs(v)>1.2)n+=Math.sign(v);T=Math.max(0,Math.min(R.length-1,n));V0=Math.max(-30,Math.min(30,v))}
    else if(q.ax==='y'){if(P>=.5||(!idle&&q.vy<-.7&&P>.15)){try{localStorage.setItem('sabr:pulled','1')}catch(x){}put()}else play(0);label()}
    else{T=Math.round(X);if(q.moving)return;var r=A.getBoundingClientRect(),o=e.clientX-r.left-r.width/2;if(Math.abs(o)>W*.52)go(T+Math.sign(o),9);else choose()}}
  A.addEventListener('pointerup',up);A.addEventListener('pointercancel',up);
  /* the bar under the title runs through the whole crate */
  var B=$('cR'),bh=false;function barAt(e){var r=$('cB').getBoundingClientRect(),n=R.length-1;go(Math.round(Math.max(0,Math.min(1,(e.clientX-r.left-8)/(r.width-16)))*n),6)}
  B.addEventListener('pointerdown',function(e){if(e.button)return;bh=true;try{B.setPointerCapture(e.pointerId)}catch(x){}barAt(e)});B.addEventListener('pointermove',function(e){if(bh)barAt(e)});
  ['pointerup','pointercancel'].forEach(function(t){B.addEventListener(t,function(){bh=false})});B.addEventListener('touchstart',function(e){e.preventDefault()},{passive:false});B.addEventListener('mousedown',function(e){e.preventDefault();B.focus({preventScroll:true})});
  B.addEventListener('input',function(){go(+B.value,6)});
  addEventListener('resize',function(){if(cv){size();if(SW!==innerWidth)slot();ct=1;cards()}});
  /* the button and a tap ask first if music is playing; pulling the record out is deliberate enough not to */
  function choose(){var x=R[front];if(!x||(anim&&anim.to===2))return;if(x.id===onId())return land();
    if(s&&/^(playing|lowering)$/.test(s.mode)){text('aN','Put on '+x.n+'?');text('aW',s.album+' comes off. SABR keeps your place in it.');$('alb').showModal();$('aGo').focus()}else put()}
  /* out of the sleeve, on to the platter, and the player takes over with the same record in the same place */
  function land(){if(calm.matches)return done();play(2,done);function done(){$('deck').className='land';setTimeout(function(){$('deck').className=''},500);shut()}}
  function put(x,el){x=x||R[front];if($('alb').open)$('alb').close();if(!x)return;if(x.id===onId())return land();
    buzz(8);clearTimeout(wantT);want=null;pick={id:x.id,t:x.n,back:s};clearTimeout(pickT);pickT=setTimeout(pickFail,20000);
    s={mode:'putting',can:true,id:x.id,album:x.n,title:'',artist:x.a,cover:x.c,side:0,sides:1,segs:[1],all:[],pos:0,dur:1,before:0,at:0,vol:s.vol};nErr='';if(el)fly(x,el,function(){if(!pick&&(!s||s.id!==x.id))return;spd=60;$('deck').className='land';setTimeout(function(){$('deck').className=''},500);paint()});else{spd=60;land()}
    post({cmd:'pick',a:x.id}).then(function(r){if(!r.on)away()}).catch(pickFail)}
  function grid(){var q=fold($('q').value.trim()),seen={},l=[];(q?L:L.filter(function(c){return c.k===tab})).forEach(function(c){c.r.forEach(function(x,i){if(seen[x.id])return;var h=fold(x.n+' '+x.a);if(q.split(/\s+/).every(function(w){return h.indexOf(w)>=0})){seen[x.id]=1;l.push('<button data-k="'+esc(c.k)+'" data-i="'+i+'"><img alt="" loading="lazy" decoding="async" src="'+esc(small(x.c))+'"><div><b>'+esc(x.n)+'</b><span>'+esc(x.a)+'</span></div></button>')}})});
    $('grid').innerHTML=l.join('');note(l.length?'':'Nothing by that name in your crates.')}
  function pickEnd(){pick=null;clearTimeout(pickT)}
  function picked(){$('say').textContent=pick.t+' is on. Press play to drop the needle.';pickEnd()}
  function pickFail(){if(!pick)return;var t=pick.t;s=pick.back;pickEnd();anim=null;P=C=0;cv=false;$('crate').hidden=true;$('cr').setAttribute('aria-label','Browse your crates');paint();if(!$('deck').hidden){text('net','That didn’t go on');return}if(s&&s.mode==='none'){nErr='Look at SABR on your computer, then try '+t+' again.';return empty()}msg('That didn’t go on','Look at SABR on your computer, then try '+t+' again.',{browse:true})}
  $('cr').onclick=function(){if(!cv)return browse();R[front]&&R[front].id===onId()?land():shut()};$('go').onclick=browse;$('cGo').onclick=choose;$('aGo').onclick=function(){put()};$('nGo').onclick=$('dGo').onclick=browse;$('nD').onclick=function(){var l=every(),i=lately()[0];if(pick||!l.length)return;if(l.length>1)l=l.filter(function(x){return x.id!==i});put(l[Math.floor(Math.random()*l.length)],$('nD'))};
  $('nS').onclick=function(e){var b=e.target.closest('button[data-id]');if(!b||pick)return;var x=every().find(function(r){return r.id===b.dataset.id});if(x)put(x,b)};$('aX').onclick=function(){$('alb').close()};
  $('cD').onclick=function(){if(R.length<2)return;var i;do i=Math.floor(Math.random()*R.length);while(i===front);buzz(8);go(i,9)};
  $('cS').onclick=function(){if(!L)return;$('q').value='';grid();$('box').showModal();$('list').scrollTop=0;$('q').focus()};$('bX').onclick=function(){$('box').close()};
  $('q').oninput=function(){grid();$('list').scrollTop=0};$('bF').onsubmit=function(e){e.preventDefault();$('q').blur()};
  $('grid').onclick=function(e){var b=e.target.closest('button');if(!b)return;$('box').close();if(b.dataset.k!==tab)load(L.find(function(c){return c.k===b.dataset.k}));go(+b.dataset.i,8)};
  $('tabs').onclick=function(e){var b=e.target.closest('button');if(!b||b.dataset.k===tab)return;load(L.find(function(c){return c.k===b.dataset.k}));ct=1;$('tabs').querySelector('[aria-pressed=true]').focus({preventScroll:true})};

  /* ---- the first time: a welcome, then the tour. Each step sits on the real control and moves on by itself once you have done it. Which record comes first decides the order: with nothing on, you start by picking one */
  var TT=null,ti=0,tk='',tX=0,hiSeen=false;
  function met(v){try{if(v)localStorage.setItem('sabr:met','1');return !!localStorage.getItem('sabr:met')}catch(e){return hiSeen}}
  function real(){return s&&s.mode!=='putting'?s.mode:''}
  var ST={
    flick:{at:'cArt',f:'fx',h:'Flick through your records',p:'Swipe left or right across the sleeves.',ok:function(){return cv&&Math.abs(T-tX)>=1&&!g}},
    pull:{at:'cArt',f:'fy',h:'Pull one out to put it on',p:'Drag up on the sleeve and its record slides out. Let go, and it goes on the deck on your computer.',ok:function(){return !cv&&/^(stopped|lifted|playing)$/.test(real())},only:1},
    play:{at:'play',r:50,h:'Lower the needle',p:'Play starts the record, and the same button pauses it. It runs front to back, so there’s no skipping.',ok:function(){return real()==='playing'}},
    flip:{at:'flip',r:50,h:'Flip the record',p:'The orange mark is where the side ends. This lights up when it’s time to turn it over.'},
    vol:{at:'vol',r:24,h:'Turn it up',p:'This sets the volume on your computer.'},
    lyr:{at:'ly',r:50,h:'Sing along',p:'When a song’s lyrics are timed, they come up by themselves. Tap here to swap between the words and the record.'},
    crates:{at:'cr',r:50,h:'Find another record',p:'Your crates open from here, any time.'},
    lock:{at:'lk',r:50,h:'Use it from your Lock Screen',p:'Off until you turn it on here. Other audio on this phone stops while it’s on.'},
    end:{h:'That’s everything',p:''}};
  function tourMay(){return s&&!pick&&s.can&&/^(none|done|playing|stopped|lifted)$/.test(s.mode)}
  /* asked for on every report from the deck, shown once */
  function greet(){if(met()||hiSeen||TT||!tourMay()||cv)return;hiSeen=true;$('hi').hidden=false;$('hiGo').focus({preventScroll:true})}
  function tourOn(){met(1);$('hi').hidden=true;var no=/^(none|done)$/.test(s?s.mode:'none');TT=(no?['flick','pull','play','flip','vol','lyr']:['play','flip','vol','lyr','crates','flick','pull']).concat($('lk').hidden?[]:['lock'],['end']);
    if(!no)TT=TT.filter(function(k){return k!=='flick'&&k!=='pull'&&!(k==='play'&&s.mode==='playing')});
    ti=0;tk='';if(no)browse();else if(cv)shut();tick()}
  function tourOff(){TT=null;$('tip').hidden=$('spot').hidden=true;delete document.body.dataset.tip;met(1)}
  function next(){ti++;tk='';if(ti>=TT.length)return tourOff();tick()}
  /* follows the control it is about, and steps aside whenever that control isn't on screen */
  function tick(){if(!TT)return;var k=TT[ti],d=ST[k],e=d.at&&$(d.at),r=e&&e.getBoundingClientRect(),up=k==='end'||(r.width>0&&!(k==='vol'&&$('vol').className));
    if(tk===k&&d.ok&&d.ok())return next();
    if(k==='vol'&&!$('deck').hidden&&$('vol').className)return next();
    if(k==='lyr'&&!$('deck').hidden&&s&&s.mode!=='putting'&&$('ly').disabled)return next();
    if(up&&(sheet.open||$('box').open||$('alb').open))up=false;if(k!=='flick'&&k!=='pull'&&(cv||!s||s.mode==='putting'))up=false;
    $('tip').hidden=!up;$('spot').hidden=!up||!e;if(up&&e)document.body.dataset.tip=k;else delete document.body.dataset.tip;if(!up)return;
    if(tk!==k){tk=k;tX=T;text('tipH',d.h);text('tipP',k==='end'?navigator.standalone||matchMedia('(display-mode: standalone)').matches?'Sit back and listen.':/iP(hone|ad|od)|Mac/.test(navigator.userAgent)?'Keep it a tap away: Share, then Add to Home Screen. It opens already connected.':'Keep it a tap away: in the browser’s menu, choose Add to Home screen. It opens already connected.':d.p);
      text('tipN',k==='end'?'':(ti+1)+' of '+(TT.length-1));$('tipX').style.visibility=k==='end'?'hidden':'';$('tipGo').style.visibility=d.only?'hidden':'';text('tipGo',k==='end'?'Done':'Next');$('spot').className=d.f||''}
    var c=$('tip'),W=innerWidth,H=innerHeight,h=c.offsetHeight,w=c.offsetWidth,x,y;
    if(!e){x=(W-w)/2;y=H-h-Math.max(16,H*.04)}
    else{var q=d.r?8:0,b=$('spot').style;b.left=r.left-q+'px';b.top=r.top-q+'px';b.width=r.width+2*q+'px';b.height=r.height+2*q+'px';b.borderRadius=d.r===50?'50%':(d.r||4)+'px';
      if(W>H){var left=r.left+r.width/2<W/2;x=left?Math.max(r.right+24,W*.75-w/2):Math.max(12,Math.min(W*.25-w/2,r.left-w-20));y=(H-h)/2;x=Math.min(x,W-w-12)}
      else{x=(W-w)/2;y=r.top+r.height/2>H/2?r.top-h-24:r.bottom+24}}
    c.style.left=x+'px';c.style.top=Math.max(12,Math.min(H-h-12,y))+'px'}
  setInterval(tick,150);
  $('hiGo').onclick=tourOn;$('hiNo').onclick=function(){met(1);$('hi').hidden=true};$('tipGo').onclick=next;$('tipX').onclick=tourOff;$('again').onclick=function(){sheet.close();if(tourMay())tourOn()};

  function hello(){var h=heard,c=room,t0=Date.now();return post({cmd:'hello'}).then(function(r){if(c!==room)return;var n=Date.now();off=r.now-n+Math.min(150,(n-t0)/4); /* the reply's own trip */if(!r.on)return away();
    /* a computer that just went away can still look connected to the relay for a few minutes; only SABR's own answer counts */
    setTimeout(function(){if(heard===h&&!document.hidden)away()},4000)}).catch(function(e){if(!s)msg('Can’t connect',e.message&&!/fetch|load/i.test(e.message)?e.message:'Check this phone’s internet connection.',{retry:true})})}
  async function listen(c){
    while(!c.signal.aborted){
      try{var r=await fetch('/api/remote',{headers:{'x-room':room,'x-as':'phone'},signal:c.signal,cache:'no-store'});if(!r.ok)throw new Error(r.status);
        var rd=r.body.getReader(),d=new TextDecoder(),b='';
        for(;;){var x=await rd.read();if(x.done)break;b+=d.decode(x.value,{stream:true});var i;while((i=b.indexOf('\n\n'))>=0){var e=b.slice(0,i);b=b.slice(i+2);
          if(e.indexOf('event: ready')===0){fails=0;hello()}
          else if(e.indexOf('data: ')===0){var n=JSON.parse(e.slice(6));if(n.list){listIn(n.list);continue}heard++;
            /* until the computer has the picked record on, its reports are about the old one */
            if(pick&&n.mode!=='off'){if(n.id!==pick.id||n.mode==='none'||n.mode==='done'){pick.back=n;continue}picked()}
            var was=s&&s.mode;s=n;if(n.id&&n.mode==='playing')lately(n.id);want=null;paint();greet();if(was!==n.mode)$('say').textContent={playing:'Playing',stopped:'Paused',lifted:'Needle up',flip:'Time to flip',done:'Record finished'}[n.mode]||''}}}
      }catch(e){if(c.signal.aborted)return;fails++;if(s)text('net','Reconnecting');else if(fails===1)hello();await new Promise(function(r){setTimeout(r,Math.min(15000,1200*fails))})}}}
  /* the line is open only while the remote is on screen, or on the Lock Screen */
  function start(){if(ac)ac.abort();if(!room||(document.hidden&&!lock))return;ac=new AbortController();listen(ac)}
  document.addEventListener('visibilitychange',function(){if(document.hidden){if(lock)return;if(ac)ac.abort();ac=null}else{start();fresh()}});
  /* a Home Screen page is resumed, not reloaded, so an old copy could stay for days: on coming back, reload if the site has a newer one */
  var ver='';
  function stamp(){return Promise.all(['/remote','/remote/app.js','/remote/lyrics.js','/remote/karaoke.js','/remote/glow.js'].map(function(u){return fetch(u,{method:'HEAD',cache:'no-store'}).then(function(r){return r.ok?r.headers.get('etag')||'':Promise.reject()})})).then(function(l){return l.join()})}
  /* a reload would switch the Lock Screen off, so it waits until that is off */
  function fresh(){stamp().then(function(v){if(ver&&v!==ver){if(lock)return;location.reload()}ver=v}).catch(function(){})}
  fresh();
  $('retry').onclick=function(){msg('Connecting','Finding your record player.');hello()};
  $('pair').onsubmit=function(e){e.preventDefault();var c=norm($('code').value);if(c.length!==12){$('mP').textContent='The code has 12 characters. It’s on SABR’s Connect a phone or tablet card.';return}keep(c);msg('Connecting','Finding your record player.');start()};
  function boot(){var h=norm(location.hash),c=h.length===12?h:'';if(!c)try{c=localStorage.getItem('sabr:remote')||''}catch(e){}
    if(c){keep(c);start()}else msg('Connect to SABR','On your computer, open SABR and choose Remote in the sidebar. Scan the code it shows with this phone’s camera, or type it here.',{pair:true})}
  addEventListener('hashchange',function(){var h=norm(location.hash);if(h.length===12&&h!==room)boot()});
  /* the splash waits for the first real screen and its cover, for five seconds at most; a tap skips it */
  (function(){var e=$('splash'),t0=Date.now(),mine=e.querySelector('svg'),to=document.querySelector('header>svg'),out=false;
    function end(){e.remove()}
    function leave(){if(out)return;out=true;clearInterval(iv);var a=mine.getBoundingClientRect(),b=to.getBoundingClientRect();e.classList.add('out');e.style.pointerEvents='none';
      if(!calm.matches&&mine.animate)mine.animate([{transform:'none'},{transform:'translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px) scale('+b.width/a.width+')'}],{duration:550,easing:'cubic-bezier(.6,0,.2,1)',fill:'forwards'});
      setTimeout(end,calm.matches?300:570)}
    var iv=setInterval(function(){var d=Date.now()-t0,c=$('cover');if(d>5000||(d>1400&&(s?!$('deck').hidden&&!c.hidden?c.complete:true:$('mH').textContent!=='Connecting')))leave()},80);
    e.onclick=leave})();
  /* ---- the small things an app does: a ring only for keyboards, no long-press menu, a list you can scroll clear of the keyboard, and a keyboard that leaves when you do */
  addEventListener('keydown',function(e){if(/^(Tab|Arrow)/.test(e.key))document.documentElement.dataset.kb=''},true);addEventListener('pointerdown',function(){delete document.documentElement.dataset.kb},true);
  addEventListener('contextmenu',function(e){if(e.target.tagName!=='INPUT')e.preventDefault()});
  if(window.visualViewport)visualViewport.addEventListener('resize',function(){$('list').style.setProperty('--kb',Math.max(0,innerHeight-visualViewport.height)+'px')});
  $('list').addEventListener('touchmove',function(){if(document.activeElement===$('q'))$('q').blur()},{passive:true});

  /* ---- the screensaver: after 32 seconds without a touch, while the phone charges. Android says when it is charging; an iPhone or iPad never tells a web page,
     so there the switch in the Lock Screen sheet stands in for it, off until turned on. While it may come up the screen is kept on, because a phone's own lock can come
     sooner than 32 seconds; ten minutes after the music stops the phone may sleep again. A side that needs flipping brings the controls back by itself */
  var sav=false,savOn=null,bat=null,lastT=Date.now(),playT=Date.now(),wl=null,wlAsk=false,savT=0,SAVE=32000;
  try{savOn=localStorage.getItem('sabr:saver')}catch(e){}
  function savWant(){return savOn===null?!!bat:savOn==='1'}
  function savPow(){return savWant()&&(!bat||bat.charging)}
  function savMay(){return savPow()&&s&&/^(playing|stopped|lifted|lowering|turning)$/.test(want||s.mode)&&!TT&&!pick&&!g&&!$('splash')&&$('hi').hidden&&!sheet.open&&!$('box').open&&!$('alb').open&&!karUp()&&!document.hidden}
  function savUI(no){$('sv').setAttribute('aria-checked',savWant());text('svP',no?'This phone won’t let a web page keep its screen on. In Settings, set Auto-Lock to longer than 30 seconds.':bat?'After 32 seconds without a touch, while this phone is charging.':'Turn it on when you plug in: this phone doesn’t tell SABR when it’s charging. It comes up after 32 seconds without a touch, and the screen stays on.')}
  function savTurn(){$('sVi').style.transform=$('sLab').style.transform='rotate('+ang.toFixed(2)+'deg)';$('sPl').style.transform='rotate('+rim.toFixed(2)+'deg)'}
  function savFill(){if($('sCo').getAttribute('src')!==s.cover){if(s.cover)$('sCo').src=s.cover;$('sCo').hidden=!s.cover}if($('sGa').innerHTML!==$('gaps').innerHTML)$('sGa').innerHTML=$('gaps').innerHTML;text('sT',s.album||s.title);text('sA',s.artist||'');
    var on=/^(playing|lowering)$/.test(want||s.mode);$('sP').className=on?'alt':'';$('sP').setAttribute('aria-label',on?'Pause':'Play');$('sL').disabled=$('ly').disabled}
  function savGlow(){glow.set(sav||'kar' in document.body.dataset,s&&s.cover,function(){return s&&s.mode==='playing'})}
  function savShow(){sav=true;clearTimeout(savT);savFill();savTurn();var e=$('sav');e.hidden=false;e.prepend($('glow'));document.body.dataset.sav='';savGlow();e.offsetWidth;e.classList.add('up')}
  /* it goes on catching touches while it fades, so the touch that wakes the remote never lands on a button under it */
  function savHide(){if(!sav)return;sav=false;tapT=Date.now();var e=$('sav');delete document.body.dataset.sav;document.body.appendChild($('glow'));savGlow();e.classList.remove('up');savT=setTimeout(function(){e.hidden=true},400)}
  function savWake(){var up=savPow()&&s&&!document.hidden&&Date.now()-playT<600000;
    if(!up){if(wl)wl.release();return}
    if(wl||wlAsk)return;if(!navigator.wakeLock)return savUI(true);wlAsk=true;
    navigator.wakeLock.request('screen').then(function(l){wlAsk=false;wl=l;l.addEventListener('release',function(){if(wl===l)wl=null});savUI()}).catch(function(){wlAsk=false;if(!document.hidden)savUI(true)})}
  /* never over the words, however they came up; the 32 seconds start again once they leave */
  function savTick(){if(s&&s.mode==='playing')playT=Date.now();if(karUp())lastT=Date.now();savWake();if(sav){if(!savMay())savHide();else savFill()}else if(Date.now()-lastT>=SAVE&&savMay())savShow()}
  setInterval(savTick,500);
  ['pointerdown','pointermove','wheel','keydown','focusin'].forEach(function(k){addEventListener(k,function(e){lastT=playT=Date.now();if(k==='keydown'&&sav){e.preventDefault();e.stopPropagation();savHide()}},{capture:true,passive:k!=='keydown'})});
  ['pointerup','pointercancel'].forEach(function(k){$('sav').addEventListener(k,function(e){if(!e.target.closest('#sC button'))savHide()})});
  $('sP').onclick=function(){if(!sav)return;$('play').onclick();savFill()};$('sL').onclick=function(){if(!sav)return;savHide();if(karUp()){kar=true;paint()}else $('ly').onclick()};
  document.addEventListener('visibilitychange',function(){lastT=Date.now();if(document.hidden)savHide();else savTick()});
  /* light, dark, or whatever the phone is set to */
  function modeUI(){var m=sabrMode();document.querySelectorAll('#md button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.m===m)})}
  $('md').onclick=function(e){var b=e.target.closest('button');if(!b)return;sabrMode(b.dataset.m);modeUI()};addEventListener('sabrmode',function(){modeUI();paint()});modeUI();
  $('sv').onclick=function(){savOn=savWant()?'0':'1';try{localStorage.setItem('sabr:saver',savOn)}catch(e){}playT=Date.now();savUI();savWake()};
  savUI();if(navigator.getBattery)navigator.getBattery().then(function(b){bat=b;b.addEventListener('chargingchange',function(){lastT=Date.now();savTick()});savUI()}).catch(function(){});
  boot();
})();
