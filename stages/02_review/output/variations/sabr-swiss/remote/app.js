/* SABR's phone remote. Shows what the deck reports and sends taps; it holds no Spotify login and plays no music itself. */
(function(){
  var $=function(i){return document.getElementById(i)},room='',s=null,off=0,ac=null,want=null,wantT=0,fails=0,segKey='',heard=0;
  function norm(t){return String(t).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'')}
  function keep(c){room=c;try{localStorage.setItem('sabr:remote',c)}catch(e){}
    /* the code stays in the address, so a Home Screen icon made from this page opens already paired */
    history.replaceState(null,'',location.pathname+'#'+c)}
  function post(b){return fetch('/api/remote',{method:'POST',headers:{'Content-Type':'application/json','x-room':room,'x-as':'phone'},body:JSON.stringify(b)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error);return j})})}
  function msg(h,p,o){o=o||{};cv=false;karPaint('');see('msg');text('mH',h);text('mP',p);$('pair').hidden=!o.pair;$('retry').hidden=!o.retry;$('go').hidden=!o.browse}
  /* words that change while you are looking at them come up instead of snapping */
  var SOFT=/^(title|song|who|nT|nA|mH|mP|net|lyT|cGt)$/;
  function text(i,t){var e=$(i);if(/^H\d$/.test(e.tagName))t=String(t).replace(/'/g,'’');if(e.textContent===t)return;var had=e.textContent;e.textContent=t;if(had&&t&&SOFT.test(i))soft(e)}
  function soft(e,x){if(calm.matches||!e.animate)return;e.animate({opacity:[0,1],translate:[x?x+'px 0':'0 5px','0 0']},{duration:240,easing:'cubic-bezier(.22,1,.36,1)'})}
  function snd(n,o){if(window.feel)feel.play(n,o)}
  /* ---- going from one screen to another. The old one is left behind as a still that fades while the new one's parts come up in reading order; what both share (the logo,
     a record on its way to the platter) moves across instead of fading */
  var cur='msg',PARTS={deck:['art','title','song','who','bar','time','ctl','vol'],crate:['cArt','cT','cA','cM','cB','cN','cC','tabs'],none:['nArt','nT','nA','nS','nC'],msg:['mH','mP','pair','go','retry']};
  function still(e,less){if(calm.matches||document.hidden||!e.animate)return;var b=e.getBoundingClientRect(),c=e.cloneNode(true),w=document.createElement('div');if(!b.width)return;
    w.className='still';w.setAttribute('aria-hidden','true');w.inert=true;c.hidden=false;c.style.cssText+=';position:fixed;margin:0;max-width:none;max-height:none;left:'+b.left+'px;top:'+b.top+'px;width:'+b.width+'px;height:'+b.height+'px';
    c.querySelectorAll('img').forEach(function(i){i.decoding='sync'});if(less)less.forEach(function(i){var x=c.querySelector('#'+i);if(x)x.style.visibility='hidden'});w.appendChild(c);document.body.appendChild(w);
    var gone=function(){w.remove()};w.animate({opacity:[1,0]},{duration:130,easing:'ease-out',fill:'forwards'}).onfinish=gone;setTimeout(gone,450)}
  function enter(n,less){if(calm.matches||document.hidden)return;var k=0;PARTS[n].forEach(function(i){var e=$(i);if(!e||e.hidden||!e.animate||(less&&less.indexOf(i)>=0))return;var big=/art$/i.test(i);
      e.animate(big?{opacity:[0,1],scale:['.94','1']}:{opacity:[0,1],translate:['0 12px','0 0']},{duration:big?420:340,delay:(big?40:100)+k++*24,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'})})}
  /* the logo keeps its place, or travels to the new one */
  function logo(go){var e=document.querySelector('header>svg'),a=e.getBoundingClientRect();go();if(calm.matches||!e.animate||$('splash'))return;var b=e.getBoundingClientRect(),x=a.left-b.left,y=a.top-b.top;
    if(b.width&&Math.abs(x)+Math.abs(y)>1)e.animate({translate:[x+'px '+y+'px','0 0']},{duration:520,easing:'cubic-bezier(.22,1,.36,1)'})}
  /* o.carry: a record is flying between the two, so neither one's record fades */
  function see(n,o){if(cur===n)return;var old=cur,show=!$('splash'),land=n==='deck'&&$('deck').className==='land',carry=land||(o&&o.carry);cur=n;
    if(show&&!(land&&old==='none'))still($(old),carry?['art','cArt','nArt']:null);
    logo(function(){['msg','none','deck','crate'].forEach(function(i){$(i).hidden=i!==n})});
    if(show&&!land&&!(o&&o.wait))enter(n)}
  function away(){s=null;$('hi').hidden=true;if(!met())hiSeen=false;lockPaint('off');pickEnd();if($('box').open)$('box').close();if($('alb').open)$('alb').close();text('net','Not Connected');msg('SABR Isn’t Open','Open SABR on your computer. This remote picks it up by itself.',{retry:true})}

  function paint(){
    if(!s)return;var m=want||s.mode;
    if(m!=='off'&&m!=='putting')lockPaint(m);
    if(m==='off')return away();
    text('net',fails?'Reconnecting':'');
    if(cv){text('net',fails?'Reconnecting':m==='flip'?'Side '+('AB'[s.side]||'A')+' Is Done':'');karPaint('');return crateMark()}
    if(m==='none')return empty();
    see('deck');modeSet(m);
    if($('cover').getAttribute('src')!==s.cover){if(s.cover){$('cover').src=s.cover;$('cover').hidden=false}else $('cover').hidden=true}
    $('art').setAttribute('aria-label',(s.album||'A record')+' on the turntable');
    var AB='AB'[s.side]||'A',two=s.sides>1;
    var say=/^(done|flip|turning)$/.test(m);
    var t0=$('title').textContent;text('title',m==='done'?'That’s the Record':say?'Side '+AB+' Is Done':s.album||s.title);if($('title').textContent!==t0)fit('title');
    text('song',m==='putting'?'Putting It On':m==='done'?'Pick the next one from your crates.':m==='flip'?'Flip '+s.album+' to keep going.':say?s.album:s.title);text('who',m==='flip'?'Push the record up, or press Flip.':say?'':s.artist);$('time').style.visibility=say||m==='putting'?'hidden':'';
    var k=s.segs.join()+'|'+all().join();if(k!==segKey){segKey=k;$('bar').querySelectorAll('u').forEach(function(u){u.remove()});
      var a=0,T=sum(all());all().forEach(function(d,i){if(i){var u=document.createElement('u');u.style.left=(a/T*100).toFixed(2)+'%';$('bar').appendChild(u)}a+=d});rings()}
    var pl=m==='playing'||m==='lowering',b=$('play');b.disabled=!/^(playing|stopped|lifted|lowering)$/.test(m);b.className=(b.disabled?'':'on')+(pl?' alt':'');b.setAttribute('aria-label',pl?'Pause':'Play');
    $('flip').disabled=m!=='flip';$('flip').className=m==='flip'?'on':'';$('flip').setAttribute('aria-label',two&&s.side===0?'Flip to Side B':'Flip');
    volPaint();clock();karPaint(m)}
  /* when a side ends, Flip slides over to where Play was and grows; when the record is over, or on again, what comes back comes up */
  function modeSet(m){var D=document.body.dataset;if(D.m===m)return;var I=['ly','play','flip','dGo'],a=I.map(function(i){return $(i).getBoundingClientRect()});D.m=m;if(calm.matches||!$('flip').animate||!$('ctl').offsetWidth||$('splash'))return;
    I.forEach(function(i,n){var e=$(i),b=e.getBoundingClientRect(),o=a[n];if(!b.width)return;if(!o.width)return e.animate({opacity:[0,1],scale:['.8','1']},{duration:360,easing:'cubic-bezier(.3,1.5,.5,1)'});
      var x=o.left+o.width/2-b.left-b.width/2,y=o.top+o.height/2-b.top-b.height/2;if(Math.abs(x)+Math.abs(y)>2)e.animate({transform:['translate('+x+'px,'+y+'px) scale('+o.width/b.width+')','none']},{duration:460,easing:'cubic-bezier(.3,1.35,.5,1)'})})}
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
    if(m==='turning'){if(!turnT){turnT=t-2600*fk;fk=0}}else if(turnT&&t-turnT>2600)turnT=0;
    /* waiting to be flipped: its near edge lifts a little now and then, and it follows a finger that pushes it up */
    var nudge=0;if(m==='flip'&&!fg){if(fk>.001)fk*=Math.exp(-dt*11);else{fk=0;var q=t%4200/700;if(q<1)nudge=.055*Math.sin(Math.PI*q)}}else if(m!=='flip'&&!turnT)fk=0;
    var k=turnT&&!calm.matches?Math.min(1,(t-turnT)/2600):calm.matches?0:Math.max(fk,nudge);if(turnT&&mine&&t-turnT>2300){mine=false;snd('land');buzz(16)}
    var e=k*k*(3-2*k),h=Math.sin(Math.PI*k);
    $('rec').style.zIndex=k&&k<1?2:'';$('rec').style.transform=k&&k<1?'translateZ(calc(var(--u)*'+(230*h).toFixed(1)+')) rotateX('+(180*e).toFixed(2)+'deg)'+(e>.5?' rotateX(180deg)':''):''}
  requestAnimationFrame(spin);
  /* fk is how far over it has been pushed, 0 to .5 (on edge). It is heavy at first, and past a third of the way it wants to go */
  var fk=0,fg=null,mine=false;
  $('art').addEventListener('pointerdown',function(e){if(e.button||!s||(want||s.mode)!=='flip')return;fg={id:e.pointerId,y:e.clientY,ly:e.clientY,lt:e.timeStamp,go:false};snd('grab');buzz(6);try{$('art').setPointerCapture(e.pointerId)}catch(x){}});
  $('art').addEventListener('pointermove',function(e){if(!fg||e.pointerId!==fg.id)return;var d=Math.max(0,(fg.y-e.clientY)/($('art').offsetHeight*.62)),was=fg.go;d=Math.min(1,d);fk=.5*(d-.085*Math.sin(2*Math.PI*d));fg.go=d>=.5;if(fg.go!==was){snd(fg.go?'free':'notch');buzz(12)}
    if(window.feel)feel.drag(Math.abs(e.clientY-fg.ly)/Math.max(4,e.timeStamp-fg.lt)*.8,.55);fg.ly=e.clientY;fg.lt=e.timeStamp});
  ['pointerup','pointercancel'].forEach(function(k){$('art').addEventListener(k,function(e){if(!fg||e.pointerId!==fg.id)return;var go=fg.go&&k==='pointerup';fg=null;if(go&&s&&(want||s.mode)==='flip')$('flip').onclick();else if(fk>.04)snd('dead')})});

  /* a tap shows at once; the deck's own report replaces it, and if none comes the real state returns */
  function tap(cmd,to){want=to;clearTimeout(wantT);var h=heard;wantT=setTimeout(function(){want=null;heard===h?away():paint()},4500);paint();
    post({cmd:cmd}).then(function(r){if(!r.on){want=null;away()}}).catch(function(){want=null;paint();$('say').textContent='That didn’t go through. Try again.';text('net','Didn’t go through')})}
  $('play').onclick=function(){if(!s)return;var p=s.mode==='playing';snd(p?'lift':'needle',{delay:p?.06:.24});tap(p?'pause':'play',p?'stopped':s.mode==='lifted'?'lowering':'playing')};
  $('flip').onclick=function(){mine=true;snd('turn',{delay:.05});tap('flip','turning')};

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
  /* an iPad has room for the words and the controls together, so there the controls stay; a phone gives the words the whole screen (owner, 2026-12-28) */
  var roomy=matchMedia('(min-width:700px) and (min-height:520.02px)');
  function bareMay(){return karUp()&&!roomy.matches&&!sav&&s&&(want||s.mode)==='playing'&&!TT&&!sheet.open&&!$('box').open&&!$('alb').open&&$('hi').hidden&&!$('splash')}
  function stage(){var d=$('deck').getBoundingClientRect(),a=$('art'),w=a.offsetWidth,W=innerWidth,H=innerHeight,low=W>H&&H<=520,top=low?46:document.querySelector('header>svg').getBoundingClientRect().bottom+20,
      z=Math.min(W-44,H-top-(low?14:24),w*1.25),y=Math.max(H/2,top+z/2),q=$('deck').style;
    q.setProperty('--mx',(W/2-d.left-a.offsetLeft-w/2).toFixed(1)+'px');q.setProperty('--my',(y-d.top-a.offsetTop-w/2).toFixed(1)+'px');q.setProperty('--ms',(z/w).toFixed(4));
    /* the words may run past the record, to the same side margins as everything else, clear of the island */
    var m=W>H?Math.max(32,parseFloat(getComputedStyle($('kh')).right)||0):20;q.setProperty('--kw',Math.min(W-2*m,1100)+'px')}
  function bare(v){if(v!==isBare())logo(function(){bareSet(v)})}
  function bareSet(v){if(v){stage();document.body.dataset.bare='';if(khN<2){khN++;clearTimeout(khT);khT=setTimeout(function(){if(isBare()){$('kh').className='up';khT=setTimeout(function(){$('kh').className=''},3500)}},900)}}else{delete document.body.dataset.bare;clearTimeout(khT);$('kh').className=''}}
  function bareTick(){if(!bareMay()){if(!karUp())bareNew=false;return bare(false)}if(isBare())return stage(); /* measured again each time, so a turn of the phone that settles late still ends up centred */if(bareNew||Date.now()-tapT>5000){bareNew=false;bare(true)}}
  /* the tap that brings the controls back must not also press the one that appears under it */
  function bareTap(){tapT=Date.now();if(!isBare())return;bare(false);document.body.dataset.kw='';clearTimeout(kwT);kwT=setTimeout(function(){delete document.body.dataset.kw},400)}
  addEventListener('pointerdown',function(e){dn={x:e.clientX,y:e.clientY};if(!isBare())tapT=Date.now()},true);
  addEventListener('pointerup',function(e){if(dn&&Math.hypot(e.clientX-dn.x,e.clientY-dn.y)<12)bareTap();else tapT=Date.now();dn=null},true);
  ['keydown','focusin','input'].forEach(function(k){addEventListener(k,function(e){if(!sav&&e.target.type!=='checkbox')bareTap()},true)});
  addEventListener('resize',function(){if(isBare())stage()});setInterval(bareTick,300);
  $('ly').onclick=function(){kar=!karUp();try{kar?localStorage.removeItem('sabr:kar'):localStorage.setItem('sabr:kar','0')}catch(e){}snd('notch',{delay:.05});paint()};

  /* volume: follows the finger at once and tells the deck at most every 400 ms, then once more where it stopped. The deck's own changes move it too, except while it is being held */
  var V=$('v'),lv=null,held=false,sentAt=0,sendT=0,freeT=0;
  function volPaint(){var has=s&&typeof s.vol==='number';$('vol').className=has?'':'old';if(!has)return;var x=lv==null?s.vol:lv;V.value=x;V.style.setProperty('--v',x/100);V.setAttribute('aria-valuetext',x+'%');$('vN').textContent=x;$('vol').style.setProperty('--vx',x/100)}
  function volSend(){clearTimeout(sendT);sendT=0;sentAt=Date.now();post({cmd:'vol',v:lv}).catch(function(){})}
  function volSet(x){x=Math.max(0,Math.min(100,Math.round(x)));clearTimeout(freeT);if(!held)freeT=setTimeout(volFree,2500);if(x===lv)return;var o=lv==null?s&&s.vol:lv;lv=x;volPaint();
    /* a notch every five, and a stop at each end */
    if(x!==o){if(x===0||x===100){snd('stop',{vol:.8});buzz(14)}else if(Math.floor(x/5)!==Math.floor(o/5)){snd('tick',{rate:.8+x/250});buzz(3)}}if(!sendT)sendT=setTimeout(volSend,Math.max(0,400-(Date.now()-sentAt)))}
  function volFree(){if(held)return;lv=null;volPaint()}
  function volAt(e){var b=$('vol').getBoundingClientRect(),r={left:b.left+V.offsetLeft,width:V.offsetWidth};var x=e.clientX-r.left,over=x<0?x:x>r.width?x-r.width:0;volSet((x-8)/(r.width-16)*100);
    /* pulled past its end, the line stretches a little and no more */
    over=calm.matches?0:Math.sign(over)*14*(1-Math.exp(-Math.abs(over)/70));V.style.transformOrigin=over<0?'100% 50%':'0 50%';V.style.transform=over?'scaleX('+(1+Math.abs(over)/V.offsetWidth)+')':''}
  V.addEventListener('pointerdown',function(e){if(e.button)return;held=true;$('vol').dataset.held='';snd('grab');buzz(6);try{V.setPointerCapture(e.pointerId)}catch(x){}volAt(e)});
  V.addEventListener('pointermove',function(e){if(held)volAt(e)});
  ['pointerup','pointercancel'].forEach(function(t){V.addEventListener(t,function(){if(!held)return;held=false;V.style.transform='';delete $('vol').dataset.held;clearTimeout(freeT);freeT=setTimeout(volFree,2500)})});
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
  function lockOff(why){lock=sound=false;au.pause();['play','pause','nexttrack'].forEach(function(k){MS.setActionHandler(k,null)});MS.metadata=null;MS.playbackState='none';try{MS.setPositionState();navigator.audioSession.type='ambient'}catch(e){}
    text('swP',why||SWP);lockUI();if(document.hidden){if(ac)ac.abort();ac=null}else fresh()}
  /* no skipping: iOS greys out every button without a handler, so back, the 15 second jumps and dragging the time bar never get one, and forward has one only while a side is waiting to be flipped */
  function skipSet(on){if(on===skipOn)return;skipOn=on;MS.setActionHandler('nexttrack',on?function(){if((want||(s&&s.mode))==='flip')$('flip').onclick()}:null)}
  function lockPaint(m){if(!lock)return;skipSet(m==='flip');
    var due=m==='flip'||m==='turning',AB=s&&'AB'[s.side]||'A',t=!s||m==='none'?['SABR','No Record On','']:m==='done'?['That’s the Record',s.artist,s.album]:m==='flip'?['Side '+AB+' Is Done','Skip to flip the record',s.album]:[s.title||s.album,s.artist,s.album];
    var k=t.join('|')+(s&&s.cover);if(k!==lKey){lKey=k;MS.metadata=new MediaMetadata({title:t[0]||'',artist:t[1]||'',album:t[2]||'',artwork:s&&s.cover?[{src:s.cover,sizes:'640x640'}]:[]})}
    var on=due||m==='playing'||m==='lowering';if(on!==sound||on===au.paused){sound=on;if(on)lockPlay();else au.pause();lPos=null}MS.playbackState=on?'playing':'paused';
    /* only when it has moved from where the phone already thinks it is: a new song, a pause, a lifted needle */
    if(s&&s.dur>0&&MS.setPositionState){var p=due||m==='done'?s.dur:Math.max(0,songAt()),n=Date.now(),g=lPos&&lPos.k===k&&lPos.d===s.dur?lPos.p+(on&&!due?(n-lPos.n)/1000:0):-9;if(Math.abs(g-p)>1.5){lPos={k:k,d:s.dur,p:p,n:n};try{MS.setPositionState({duration:s.dur,playbackRate:1,position:Math.min(s.dur,p)})}catch(e){}}}}
  var SWP=$('swP').textContent,sheet=$('sheet');
  if(MS&&window.MediaMetadata&&sheet.showModal){$('lk').hidden=false;lockUI();
    $('lk').onclick=function(){sheet.showModal();sheet.focus();pills()};$('ok').onclick=function(){shutD(sheet)};$('sw').onclick=function(){lock?lockOff():lockOn()};
}
  [sheet,$('alb')].forEach(function(d){d.addEventListener('click',function(e){if(e.target!==d)return;var r=d.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right){snd('close');shutD(d)}})});
  /* a sheet leaves the way it came. It can be pulled down by its handle: past a third of the way, or thrown, it goes; upwards it only gives a little */
  function shutD(d,then){if(!d.open||d.classList.contains('bye'))return;d.classList.add('bye');setTimeout(function(){d.classList.remove('bye');d.style.transform=d.style.animation='';if(d.open)d.close();if(then)then()},calm.matches?0:210)}
  [sheet,$('alb'),$('box')].forEach(function(d){d.addEventListener('cancel',function(e){e.preventDefault();snd('close');shutD(d)});
    var h=d.querySelector('.gr'),p=null;if(!h)return;
    h.addEventListener('pointerdown',function(e){if(e.button)return;p={y:e.clientY,ly:e.clientY,t:e.timeStamp,v:0,go:false};d.style.transition='none';d.style.animation='none';snd('grab');buzz(6);try{h.setPointerCapture(e.pointerId)}catch(x){}});
    h.addEventListener('pointermove',function(e){if(!p)return;var y=e.clientY-p.y,was=p.go;p.v=p.v*.5+(e.clientY-p.ly)/Math.max(1,e.timeStamp-p.t)*.5;p.ly=e.clientY;p.t=e.timeStamp;p.go=y>d.offsetHeight/3;if(p.go!==was){snd('notch');buzz(8)}d.style.transform='translateY('+(y<0?-16*(1-Math.exp(y/90)):y)+'px)'});
    ['pointerup','pointercancel'].forEach(function(k){h.addEventListener(k,function(){if(!p)return;var go=k==='pointerup'&&(p.go||p.v>.6);p=null;d.style.transition='';d.offsetWidth;if(go){snd('close');shutD(d)}else d.style.transform=''})})});
  /* the raised key in a row of choices slides to the one you pick */
  function pill(b){var e=b.querySelector('[aria-pressed=true]');if(!e||!e.offsetWidth)return;b.style.setProperty('--pl',e.offsetLeft+'px');b.style.setProperty('--pw',e.offsetWidth+'px');if(!('pill' in b.dataset)){b.offsetWidth;requestAnimationFrame(function(){b.dataset.pill=''})}}
  function pills(){pill($('tabs'));pill($('md').lastElementChild)}
  addEventListener('resize',pills);if(document.fonts)document.fonts.addEventListener('loadingdone',pills);

  /* ---- the crates. The computer says which records are in them; names, covers and lengths come from the same file its demo uses, so none of this asks Spotify for anything but sleeve pictures ---- */
  var DB=null,L=null,Lre='',parts={},Lat=0,Lt=0,tab='',pick=null,pickT=0,chosen=null;
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function fold(t){return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’.]/g,'')}
  function small(u){return u.replace('ab67616d0000b273','ab67616d00001e02')} /* Spotify's 300 px sleeve instead of the 640 */
  function rec(r){var id=typeof r==='string'?r:r[0],d=DB[id];return d?{id:id,y:(d.date||'').slice(0,4),n:d.name,a:d.artist,c:d.cover||'',k:d.t.length,s:d.t.reduce(function(x,t){return x+t[2]/1000},0)}:typeof r==='string'?null:{id:id,n:r[1],a:r[2],c:r[3]}}
  function note(t){$('bN').textContent=t||'';$('bN').hidden=!t}
  /* on a phone the title is large and has one line: a long one steps down before it is cut */
  function fit(id){var e=$(id),z;if(window.sabrKern)sabrKern(e);e.style.fontSize='';if(!matchMedia('(orientation:landscape) and (max-height:520px),(orientation:portrait)').matches)return;z=parseFloat(getComputedStyle(e).fontSize);while(z>24&&e.scrollWidth>e.clientWidth+1)e.style.fontSize=(z-=2)+'px'}
  addEventListener('resize',function(){fit('title');fit('cT')});
  var fly2=false;
  function browse(){if(!s)return;if(s.can===false){text('net','Reload SABR on your computer to browse');return}cv=true;nErr='';fly2=!calm.matches&&cur==='deck'&&!!L&&!!onId()&&L.some(function(c){return c.r.some(function(r){return r.id===onId()})});see('crate',{carry:fly2,wait:true});$('cr').setAttribute('aria-label','Back');P=C=0;V0=0;
    if(L)load(home(),true);else{enter('crate',['cArt']);cards();text('cT','Getting Your Crates');text('cA','');text('cM','')}paint();if(!L||Date.now()-Lat>6e4)ask()}
  function shut(){cv=false;$('cr').setAttribute('aria-label','Browse your crates');paint()}
  function ask(){clearTimeout(Lt);parts={};Lre='';
    Lt=setTimeout(function(){if(!L&&cv)text('cT','Crates Didn’t Load'),text('cA','Reload SABR on your computer, then open this again.')},9000);
    Promise.all([DB||fetch('/assets/demo.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){DB=j.albums}),post({cmd:'crates'})]).then(function(r){if(!r[1].on)return away();Lre=r[1].id;listDone()}).catch(function(){clearTimeout(Lt);if(!L&&cv)text('cT','Crates Didn’t Load'),text('cA','Couldn’t get your crates. Check this phone’s internet connection.')})}
  /* parts can arrive before the reply that says which request they answer */
  function listIn(l){var p=parts[l.re]||(parts[l.re]=[]);p[l.i]=l;listDone()}
  function listDone(){var p=parts[Lre];if(!DB||!p)return;var of=p.find(Boolean).of;for(var i=0;i<of;i++)if(!p[i])return;clearTimeout(Lt);
    var o=[];p.forEach(function(x){if(!x.k)return;var c=o.find(function(y){return y.k===x.k});if(!c)o.push(c={k:x.k,t:x.t==='Your Crate'?'Yours':x.t.replace(/ Crate$/,''),r:[]});c.r=c.r.concat(x.rows.map(rec).filter(Boolean))});
    var same=L&&JSON.stringify(L)===JSON.stringify(o);L=o;Lat=Date.now();parts={};if(!same&&cv)load(home(),true);if(!$('none').hidden)empty()}
  /* ---- no record on: an empty platter, four sleeves to put on with one tap, the crates, or a record chosen for you. The records you had on last come first, then one from each crate in turn ---- */
  var nErr='',nKey='',nAsk=0;
  function lately(id){var l=[];try{l=JSON.parse(localStorage.getItem('sabr:last')||'[]')}catch(e){}if(id&&l[0]!==id){l=[id].concat(l.filter(function(x){return x!==id})).slice(0,8);try{localStorage.setItem('sabr:last',JSON.stringify(l))}catch(e){}}return l}
  function every(){var o=[],seen={},n=0;(L||[]).forEach(function(c){n=Math.max(n,c.r.length)});for(var i=0;i<n;i++)L.forEach(function(c){var x=c.r[i];if(x&&!seen[x.id]){seen[x.id]=1;o.push(x)}});return o}
  function empty(){karPaint('');see('none');
    if(s.can&&!L&&Date.now()-nAsk>12e3){nAsk=Date.now();ask();[9500,12500].forEach(function(t){setTimeout(function(){if(!$('none').hidden&&s)empty()},t)})}
    var A=every(),last=lately(),four=last.map(function(id){return A.find(function(x){return x.id===id})}).filter(Boolean),wait=s.can&&!L&&Date.now()-nAsk<9e3;A.forEach(function(x){if(four.indexOf(x)<0)four.push(x)});four=s.can?four.slice(0,4):[];$('none').toggleAttribute('data-off',!s.can);
    text('nT',nErr?'That Didn’t Go On':s.can===false?'Nearly There':'No Record On');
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
  var X=0,V0=0,T=0,P=0,C=0,anim=null,H=0,bump=false,R=[],els={},at={},front=-1,g=null,ct=0,W=1,big=0;
  function onId(){var q=pick?pick.back:s;return q&&q.mode!=='none'&&q.mode!=='done'?q.id:''}
  function buzz(n){if(window.feel)feel.buzz(n)}
  /* open on the record that is on, in whichever crate holds it */
  function home(){var id=onId(),c=[L.find(function(x){return x.k===tab})].concat(L).filter(Boolean),h=c.find(function(x){return x.r.some(function(r){return r.id===id})});return h||c[0]}
  function load(c,open){if(!c)return text('cT','No Crates Yet');var was=L.findIndex(function(x){return x.k===tab}),dir=Math.sign(L.indexOf(c)-was)||1;var i=c.r.findIndex(function(r){return r.id===onId()});tab=c.k;R=c.r;front=-1;for(var k in els)els[k].remove();els={};
    T=Math.min(R.length-1,open&&i>=0?i:at[tab]||0);T=Math.max(0,T);X=open?T:T+dir*2.4;if(!open){snd('sleeve',{pan:dir*.4,rate:.85});soft($('cNp'),dir*18)}V0=0;$('cR').max=Math.max(0,R.length-1);
    $('tabs').innerHTML=L.map(function(x){return '<button data-k="'+esc(x.k)+'" aria-pressed="'+(x===c)+'">'+esc(x.t)+'</button>'}).join('');pill($('tabs'));
    size();if(open||SW!==innerWidth)slot();crateMark();if(!R.length){text('cT','Nothing in Here Yet');text('cA','');text('cM','')}
    /* the record on the platter goes back in its sleeve */
    if(open&&i>=0&&!calm.matches){P=C=1;enter('crate',['cArt']);play(0,null);snd('back',{delay:.12})}else if(open)enter('crate');cards()}
  var DX=0,DY=0,FN=.3,NX=.84,SW=0;
  function size(){var a=$('cArt'),l=innerWidth>innerHeight;W=(l?a.offsetHeight:a.offsetWidth*.92)||1;l=l||innerWidth>=700;FN=l?Math.max(.5,Math.min(.8,(innerWidth/2/W-1.2)/2)):.3;NX=l?1:.84}
  /* where the player keeps its platter, seen from the middle of the sleeves, so a record can fly between the two */
  function slot(){SW=innerWidth;var a=$('cArt').getBoundingClientRect(),d=$('deck').hidden,b;$('crate').hidden=true;$('deck').hidden=false;b=$('art').getBoundingClientRect();$('deck').hidden=d;$('crate').hidden=false;
    DX=b.width?b.left+b.width/2-a.left-a.width/2:0;DY=b.width?b.top+b.height/2-a.top-a.height/2:0}
  function crateMark(){if(!L)return;var i=R.findIndex(function(r){return r.id===onId()}),p=R.length>1?i/(R.length-1)*100:0;$('cP').hidden=$('cL').hidden=i<0;if(i>=0){$('cP').style.left=inset(p);$('cL').style.left='clamp(5.6em,'+p+'%,100% - 5.6em)'}label()}
  function label(){var me=R[front]&&R[front].id===onId(),t=P>=.5&&g?'Let go':me?'On now':'Put it on';text('cGt',t);$('cGo').setAttribute('aria-label',me?'Back to the deck':'Put it on');$('cGo').disabled=!R[front]}
  var sldT=0;/* one sleeve past another: a swish and a tick, thinned out when they fly by */
  function slide(d){var n=performance.now(),fast=n-sldT<70;if(n-sldT<45)return;sldT=n;snd('sleeve',{pan:d*.4,vol:fast?.55:.9,rate:.92+Math.random()*.16});buzz(fast?3:6)}
  function face(i){var x=R[i];if(!x)return;var d=front<0?0:Math.sign(i-front);if(d&&!pick)slide(d);front=i;at[tab]=i;text('cT',x.n);fit('cT');text('cA',x.a);if(d)[$('cT'),$('cA'),$('cM')].forEach(function(e){soft(e,d*14)});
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
      e.style.transform='perspective('+(W*4).toFixed(0)+'px) translate3d('+((a*NX+(o-a)*FN)*W+a*C*W*.5).toFixed(1)+'px,'+y.toFixed(1)+'px,'+(-Math.abs(a)*W*.3).toFixed(1)+'px) rotateY('+(-a*44).toFixed(1)+'deg)'+(me&&H>.003?' scale('+(1-.022*H).toFixed(4)+')':'');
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
    H+=((g&&!g.ax?1:0)-H)*Math.min(1,dt*20); /* the sleeve gives under a finger */
    if(!g){var w=11.5,f=T-X;V0+=(f*w*w-1.72*w*V0)*dt;X+=V0*dt;if(Math.abs(T-X)<.0005&&Math.abs(V0)<.005&&H<.003){H=0;X=T;V0=0;if(!anim&&!ct)return;ct=0}else ct=1}
    cards()})(0);
  function go(i,far){i=Math.max(0,Math.min(R.length-1,i));if(Math.abs(i-X)>far)X=i-Math.sign(i-X)*far;T=i;if(calm.matches){X=T;V0=0}ct=1}
  /* one finger does it all: sideways flicks through, up pulls the record out */
  var A=$('cArt');
  A.addEventListener('pointerdown',function(e){if(e.button||g||!R.length||(anim&&anim.to===2))return;size();anim=null;g={id:e.pointerId,x:e.clientX,y:e.clientY,X:X,ax:'',v:0,lx:e.clientX,lt:e.timeStamp,vy:0,ly:e.clientY,moving:Math.abs(V0)>1};V0=0;try{A.setPointerCapture(e.pointerId)}catch(x){}});
  A.addEventListener('pointermove',function(e){if(!g||e.pointerId!==g.id)return;var dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.ax){if(Math.hypot(dx,dy)<8)return;g.ax=-dy>Math.abs(dx)?'y':'x';if(g.ax==='y'){X=T=Math.round(X);cards()}} /* the record under the finger is the one that comes out */
    var dt=Math.max(1,e.timeStamp-g.lt);
    if(g.ax==='x'){var n=g.X-dx/(W*.72),m=R.length-1;var past=n<0?-n:n>m?n-m:0;X=past?(n<0?0:m)+(n<0?-1:1)*.42*(1-Math.exp(-past*1.5)):n; /* the end of the crate: it gives less the harder you pull */
      if(past>.04!==bump){bump=past>.04;if(bump){snd('stop',{pan:n<0?-.3:.3});buzz(14)}}g.v=g.v*.6+-(e.clientX-g.lx)/(W*.72)/dt*400}
    else{var was=P>=.5,d=Math.max(0,Math.min(1,-dy/(W*.62)));P=d-.075*Math.sin(2*Math.PI*d); /* the sleeve grips it, lets go halfway, then it is nearly out */
      if(window.feel)feel.drag(Math.abs(e.clientY-g.ly)/dt*.9*(P>0&&P<1?1:0));if(P>=.5!==was){snd(P>=.5?'free':'notch');buzz(P>=.5?14:6);label()}g.vy=g.vy*.6+(e.clientY-g.ly)/dt*.4}
    g.lx=e.clientX;g.ly=e.clientY;g.lt=e.timeStamp;ct=1});
  function up(e){if(!g||e.pointerId!==g.id)return;var q=g;g=null;ct=1;bump=false;var idle=e.timeStamp-q.lt>90;
    if(e.type==='pointercancel'){T=Math.max(0,Math.min(R.length-1,Math.round(X)));if(P)play(0);return label()}
    if(q.ax==='x'){var v=idle?0:q.v,n=Math.round(X+v*.16);if(n===Math.round(q.X)&&Math.abs(v)>1.2)n+=Math.sign(v);T=Math.max(0,Math.min(R.length-1,n));V0=Math.max(-30,Math.min(30,v))}
    else if(q.ax==='y'){if(P>=.5||(!idle&&q.vy<-.7&&P>.15)){try{localStorage.setItem('sabr:pulled','1')}catch(x){}put()}else{if(P>.08)snd('back',{rate:1.5,vol:.7});play(0)}label()}
    else{T=Math.round(X);if(q.moving)return;var r=A.getBoundingClientRect(),o=e.clientX-r.left-r.width/2;if(Math.abs(o)>W*.52)step(Math.sign(o));else{snd('tap');buzz(8);choose()}}}
  /* one along; past the last there is only the end of the crate */
  function step(d){if(T+d>=0&&T+d<R.length)return go(T+d,9);snd('stop',{pan:d*.3});buzz(14);if(!calm.matches){V0=d*3.2;ct=1}}
  A.addEventListener('pointerup',up);A.addEventListener('pointercancel',up);
  /* the bar under the title runs through the whole crate */
  var B=$('cR'),bh=false;function barAt(e){var r=$('cB').getBoundingClientRect(),n=R.length-1;go(Math.round(Math.max(0,Math.min(1,(e.clientX-r.left-8)/(r.width-16)))*n),6)}
  B.addEventListener('pointerdown',function(e){if(e.button)return;bh=true;$('cB').dataset.held='';snd('grab');buzz(6);try{B.setPointerCapture(e.pointerId)}catch(x){}barAt(e)});B.addEventListener('pointermove',function(e){if(bh)barAt(e)});
  ['pointerup','pointercancel'].forEach(function(t){B.addEventListener(t,function(){bh=false;delete $('cB').dataset.held})});B.addEventListener('touchstart',function(e){e.preventDefault()},{passive:false});B.addEventListener('mousedown',function(e){e.preventDefault();B.focus({preventScroll:true})});
  B.addEventListener('input',function(){go(+B.value,6)});
  addEventListener('resize',function(){if(cv){size();if(SW!==innerWidth)slot();ct=1;cards()}});
  /* the button and a tap ask first if music is playing; pulling the record out is deliberate enough not to */
  function choose(){var x=R[front];if(!x||(anim&&anim.to===2))return;if(x.id===onId())return land();
    if(s&&/^(playing|lowering)$/.test(s.mode)){text('aN','Put On '+x.n+'?');text('aW',s.album+' comes off. SABR keeps your place in it.');snd('open',{vol:.7});$('alb').showModal();$('aGo').focus()}else put()}
  /* out of the sleeve, on to the platter, and the player takes over with the same record in the same place */
  function land(){if(calm.matches)return done();snd('fly',{delay:.08});play(2,done);function done(){snd('land');buzz(16);$('deck').className='land';setTimeout(function(){$('deck').className=''},500);shut()}}
  function put(x,el){x=x||R[front];if($('alb').open)shutD($('alb'));if(!x)return;if(x.id===onId())return land();
    if(P<.5)snd('out',{delay:.05,rate:1.15});clearTimeout(wantT);want=null;pick={id:x.id,t:x.n,back:s};clearTimeout(pickT);pickT=setTimeout(pickFail,20000);
    s={mode:'putting',can:true,id:x.id,album:x.n,title:'',artist:x.a,cover:x.c,side:0,sides:1,segs:[1],all:[],pos:0,dur:1,before:0,at:0,vol:s.vol};nErr='';if(el)fly(x,el,function(){snd('land');buzz(16);if(!pick&&(!s||s.id!==x.id))return;spd=60;$('deck').className='land';setTimeout(function(){$('deck').className=''},500);paint()});else{spd=60;land()}
    post({cmd:'pick',a:x.id}).then(function(r){if(!r.on)away()}).catch(pickFail)}
  function grid(){var q=fold($('q').value.trim()),seen={},l=[];(q?L:L.filter(function(c){return c.k===tab})).forEach(function(c){c.r.forEach(function(x,i){if(seen[x.id])return;var h=fold(x.n+' '+x.a);if(q.split(/\s+/).every(function(w){return h.indexOf(w)>=0})){seen[x.id]=1;l.push('<button data-k="'+esc(c.k)+'" data-i="'+i+'"><img alt="" loading="lazy" decoding="async" src="'+esc(small(x.c))+'"><div><b>'+esc(x.n)+'</b><span>'+esc(x.a)+'</span></div></button>')}})});
    $('grid').innerHTML=l.join('');note(l.length?'':'Nothing by that name in your crates.')}
  function pickEnd(){pick=null;clearTimeout(pickT)}
  function picked(){$('say').textContent=pick.t+' is on. Press play to drop the needle.';pickEnd()}
  function pickFail(){if(!pick)return;var t=pick.t;s=pick.back;pickEnd();anim=null;P=C=0;cv=false;$('cr').setAttribute('aria-label','Browse your crates');paint();if(!$('deck').hidden){text('net','That Didn’t Go On');return}if(s&&s.mode==='none'){nErr='Look at SABR on your computer, then try '+t+' again.';return empty()}msg('That Didn’t Go On','Look at SABR on your computer, then try '+t+' again.',{browse:true})}
  $('cr').onclick=function(){if(!cv)return browse();R[front]&&R[front].id===onId()?land():shut()};$('go').onclick=browse;$('cGo').onclick=choose;$('aGo').onclick=function(){put()};$('nGo').onclick=$('dGo').onclick=function(){browse()};$('nD').onclick=function(){var l=every(),i=lately()[0];if(pick||!l.length)return;if(l.length>1)l=l.filter(function(x){return x.id!==i});put(l[Math.floor(Math.random()*l.length)],$('nD'))};
  $('nS').onclick=function(e){var b=e.target.closest('button[data-id]');if(!b||pick)return;var x=every().find(function(r){return r.id===b.dataset.id});if(x)put(x,b)};$('aX').onclick=function(){shutD($('alb'))};
  $('cD').onclick=function(){if(R.length<2)return;var i;do i=Math.floor(Math.random()*R.length);while(i===front);go(i,9)};
  $('cS').onclick=function(){if(!L)return;$('q').value='';grid();$('box').showModal();$('list').scrollTop=0;$('q').focus()};$('bX').onclick=function(){shutD($('box'))};
  $('q').oninput=function(){grid();$('list').scrollTop=0};$('bF').onsubmit=function(e){e.preventDefault();$('q').blur()};
  $('grid').onclick=function(e){var b=e.target.closest('button');if(!b)return;shutD($('box'));if(b.dataset.k!==tab)load(L.find(function(c){return c.k===b.dataset.k}));go(+b.dataset.i,8)};
  $('tabs').onclick=function(e){var b=e.target.closest('button');if(!b||b.dataset.k===tab)return;load(L.find(function(c){return c.k===b.dataset.k}));ct=1;$('tabs').querySelector('[aria-pressed=true]').focus({preventScroll:true})};

  /* ---- the first time: a welcome, then the tour. Each step sits on the real control and moves on by itself once you have done it. Which record comes first decides the order: with nothing on, you start by picking one */
  var TT=null,ti=0,tk='',tX=0,hiSeen=false;
  function met(v){try{if(v)localStorage.setItem('sabr:met','1');return !!localStorage.getItem('sabr:met')}catch(e){return hiSeen}}
  function real(){return s&&s.mode!=='putting'?s.mode:''}
  var ST={
    flick:{at:'cArt',f:'fx',h:'Flick Through Your Records',p:'Swipe left or right across the sleeves.',ok:function(){return cv&&Math.abs(T-tX)>=1&&!g}},
    pull:{at:'cArt',f:'fy',h:'Pull One Out to Put It On',p:'Drag up on the sleeve and its record slides out. Let go, and it goes on the deck on your computer.',ok:function(){return !cv&&/^(stopped|lifted|playing)$/.test(real())},only:1},
    play:{at:'play',r:50,h:'Lower the Needle',p:'Play starts the record, and the same button pauses it. It plays in order, so there’s no skipping.',ok:function(){return real()==='playing'}},
    flip:{at:'flip',r:50,h:'Flip the Record',p:'The orange mark is where the side ends. This lights up when it’s time to turn it over.'},
    vol:{at:'vol',r:24,h:'Turn It Up',p:'This sets the volume on your computer.'},
    lyr:{at:'ly',r:50,h:'Sing Along',p:'When a song’s lyrics are timed, they come up by themselves. Tap here to swap between the words and the record.'},
    crates:{at:'cr',r:50,h:'Find Another Record',p:'Your crates open from here, any time.'},
    lock:{at:'lk',r:50,h:'Use It from Your Lock Screen',p:'Off until you turn it on here. Other audio on this phone stops while it’s on.'},
    end:{h:'That’s Everything',p:''}};
  function tourMay(){return s&&!pick&&s.can&&/^(none|done|playing|stopped|lifted)$/.test(s.mode)}
  /* asked for on every report from the deck, shown once */
  function greet(){if(met()||hiSeen||TT||!tourMay()||cv)return;hiSeen=true;$('hi').hidden=false;$('hiGo').focus({preventScroll:true})}
  function tourOn(){met(1);still($('hi'));$('hi').hidden=true;var no=/^(none|done)$/.test(s?s.mode:'none');TT=(no?['flick','pull','play','flip','vol','lyr']:['play','flip','vol','lyr','crates','flick','pull']).concat($('lk').hidden?[]:['lock'],['end']);
    if(!no)TT=TT.filter(function(k){return k!=='flick'&&k!=='pull'&&!(k==='play'&&s.mode==='playing')});
    ti=0;tk='';if(no)browse();else if(cv)shut();tick()}
  function tourOff(){TT=null;still($('tip'));$('tip').hidden=$('spot').hidden=true;delete document.body.dataset.tip;met(1)}
  function next(){if(ti<TT.length-1)snd('done',{delay:.1,vol:.8});ti++;tk='';if(ti>=TT.length)return tourOff();tick()}
  /* follows the control it is about, and steps aside whenever that control isn't on screen */
  function tick(){if(!TT)return;var k=TT[ti],d=ST[k],e=d.at&&$(d.at),r=e&&e.getBoundingClientRect(),up=k==='end'||(r.width>0&&!(k==='vol'&&$('vol').className));
    if(tk===k&&d.ok&&d.ok())return next();
    if(k==='vol'&&!$('deck').hidden&&$('vol').className)return next();
    if(k==='lyr'&&!$('deck').hidden&&s&&s.mode!=='putting'&&$('ly').disabled)return next();
    if(up&&(sheet.open||$('box').open||$('alb').open))up=false;if(k!=='flick'&&k!=='pull'&&(cv||!s||s.mode==='putting'))up=false;
    $('tip').hidden=!up;$('spot').hidden=!up||!e;if(up&&e)document.body.dataset.tip=k;else delete document.body.dataset.tip;if(!up)return;
    if(tk!==k){if(tk)[$('tipH'),$('tipP')].forEach(function(e){soft(e,12)});tk=k;tX=T;text('tipH',d.h);text('tipP',k==='end'?navigator.standalone||matchMedia('(display-mode: standalone)').matches?'Sit back and listen.':/iP(hone|ad|od)|Mac/.test(navigator.userAgent)?'Keep it a tap away: Share, then Add to Home Screen. It opens already connected.':'Keep it a tap away: in the browser’s menu, choose Add to Home screen. It opens already connected.':d.p);
      text('tipN',k==='end'?'':(ti+1)+' of '+(TT.length-1));$('tipX').style.visibility=k==='end'?'hidden':'';$('tipGo').style.visibility=d.only?'hidden':'';text('tipGo',k==='end'?'Done':'Next');$('spot').className=d.f||''}
    var c=$('tip'),W=innerWidth,H=innerHeight,h=c.offsetHeight,w=c.offsetWidth,x,y;
    if(!e){x=(W-w)/2;y=H-h-Math.max(16,H*.04)}
    else{var q=d.r?8:0,b=$('spot').style;b.left=r.left-q+'px';b.top=r.top-q+'px';b.width=r.width+2*q+'px';b.height=r.height+2*q+'px';b.borderRadius=d.r===50?'50%':(d.r||4)+'px';
      if(W>H){var left=r.left+r.width/2<W/2;x=left?Math.max(r.right+24,W*.75-w/2):Math.max(12,Math.min(W*.25-w/2,r.left-w-20));y=(H-h)/2;x=Math.min(x,W-w-12)}
      else{x=(W-w)/2;y=r.top+r.height/2>H/2?r.top-h-24:r.bottom+24}}
    c.style.left=x+'px';c.style.top=Math.max(12,Math.min(H-h-12,y))+'px'}
  setInterval(tick,150);
  $('hiGo').onclick=tourOn;$('hiNo').onclick=function(){met(1);still($('hi'));$('hi').hidden=true};$('tipGo').onclick=next;$('tipX').onclick=tourOff;$('again').onclick=function(){shutD(sheet,function(){if(tourMay())tourOn()})};

  function hello(){var h=heard,c=room,t0=Date.now();return post({cmd:'hello'}).then(function(r){if(c!==room)return;var n=Date.now();off=r.now-n+Math.min(150,(n-t0)/4); /* the reply's own trip */
    /* no phone has been here for a while, so the computer only looks in now and then. It answers by itself when it does */
    if(r.nap){if(s)text('net','Reconnecting');setTimeout(function(){if(heard===h&&c===room&&!document.hidden)away()},24000);return}
    if(!r.on)return away();
    /* a computer that just went away can still look connected to the relay for a few minutes; only SABR's own answer counts */
    setTimeout(function(){if(heard===h&&!document.hidden)away()},4000)}).catch(function(e){if(!s)msg('Can’t Connect',e.message&&!/fetch|load/i.test(e.message)?e.message:'Check this phone’s internet connection.',{retry:true})})}
  async function listen(c){
    while(!c.signal.aborted){
      try{var up=false,r=await fetch('/api/remote',{headers:{'x-room':room,'x-as':'phone'},signal:c.signal,cache:'no-store'});if(!r.ok)throw new Error(r.status);
        var rd=r.body.getReader(),d=new TextDecoder(),b='';
        for(;;){var x=await rd.read();if(x.done)break;b+=d.decode(x.value,{stream:true});var i;while((i=b.indexOf('\n\n'))>=0){var e=b.slice(0,i);b=b.slice(i+2);
          if(e.indexOf('event: ready')===0){up=true;fails=0;hello()}
          else if(e.indexOf('data: ')===0){var n=JSON.parse(e.slice(6));if(n.list){listIn(n.list);continue}heard++;
            /* until the computer has the picked record on, its reports are about the old one */
            if(pick&&n.mode!=='off'){if(n.id!==pick.id||n.mode==='none'||n.mode==='done'){pick.back=n;continue}picked()}
            var was=s&&s.mode;s=n;if(n.id&&n.mode==='playing')lately(n.id);want=null;if(was===undefined||was===null)snd('done');else if(n.mode==='flip'&&was!=='flip'){snd('side');buzz([30,90,30])}paint();greet();if(was!==n.mode)$('say').textContent={playing:'Playing',stopped:'Paused',lifted:'Needle up',flip:'Time to flip',done:'Record finished'}[n.mode]||''}}}
        if(!up)throw 0
      }catch(e){if(c.signal.aborted)return;fails++;if(s)text('net','Reconnecting');else if(fails===1)hello();await new Promise(function(r){setTimeout(r,Math.min(15000,1200*fails))})}}}
  /* the line is open only while the remote is on screen, or on the Lock Screen */
  function start(){if(ac)ac.abort();if(!room||(document.hidden&&!lock))return;ac=new AbortController();listen(ac)}
  document.addEventListener('visibilitychange',function(){if(document.hidden){if(lock)return;if(ac)ac.abort();ac=null}else{start();fresh()}});
  /* a Home Screen page is resumed, not reloaded, so an old copy could stay for days: on coming back, reload if the site has a newer one */
  var ver='';
  function stamp(){return Promise.all(['/remote','/remote/app.js','/remote/lyrics.js','/remote/karaoke.js','/remote/glow.js','/remote/feel.js'].map(function(u){return fetch(u,{method:'HEAD',cache:'no-store'}).then(function(r){return r.ok?r.headers.get('etag')||'':Promise.reject()})})).then(function(l){return l.join()})}
  /* a reload would switch the Lock Screen off, so it waits until that is off */
  function fresh(){stamp().then(function(v){if(ver&&v!==ver){if(lock)return;location.reload()}ver=v}).catch(function(){})}
  fresh();
  $('retry').onclick=function(){msg('Connecting','Looking for SABR on your computer.');hello()};
  $('pair').onsubmit=function(e){e.preventDefault();var c=norm($('code').value);if(c.length!==12){$('mP').textContent='The code has 12 characters. It’s on SABR’s Connect a phone or tablet card.';return}keep(c);msg('Connecting','Looking for SABR on your computer.');start()};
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
  function savShow(){sav=true;clearTimeout(savT);savFill();savTurn();var e=$('sav');e.hidden=false;e.prepend($('glow'));document.body.dataset.sav='';savGlow();e.offsetWidth;e.classList.add('up');savMove(true);$('art').style.visibility='hidden'}
  /* the record itself goes from its place in the player to the middle, and back; the player's own is out of sight meanwhile, so there is only ever one */
  function savMove(to){var a=$('art').getBoundingClientRect(),e=$('sArt');if(calm.matches||!e.animate||!a.width)return;e.getAnimations().forEach(function(x){x.cancel()});var b=e.getBoundingClientRect(),f='translate('+(a.left+a.width/2-b.left-b.width/2)+'px,'+(a.top+a.height/2-b.top-b.height/2)+'px) scale('+a.width/b.width+')';
    e.animate({transform:to?[f,'none']:['none',f]},to?{duration:1100,easing:'cubic-bezier(.3,0,.1,1)'}:{duration:380,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'})}
  /* it goes on catching touches while it fades, so the touch that wakes the remote never lands on a button under it */
  function savHide(){if(!sav)return;sav=false;tapT=Date.now();var e=$('sav');delete document.body.dataset.sav;document.body.appendChild($('glow'));savGlow();e.classList.remove('up');savMove(false);savT=setTimeout(function(){$('art').style.visibility='';e.hidden=true},400)}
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
  function modeUI(){var m=sabrMode();document.querySelectorAll('#md button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.m===m)});pill($('md').lastElementChild)}
  $('md').onclick=function(e){var b=e.target.closest('button');if(!b)return;var go=function(){sabrMode(b.dataset.m);modeUI()};document.startViewTransition&&!calm.matches&&!document.hidden?document.startViewTransition(go):go()};addEventListener('sabrmode',function(){modeUI();paint()});modeUI();
  $('sv').onclick=function(){savOn=savWant()?'0':'1';try{localStorage.setItem('sabr:saver',savOn)}catch(e){}playT=Date.now();savUI();savWake()};
  savUI();if(navigator.getBattery)navigator.getBattery().then(function(b){bat=b;b.addEventListener('chargingchange',function(){lastT=Date.now();savTick()});savUI()}).catch(function(){});
  boot();
})();
