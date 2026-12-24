/* SABR's phone remote. Shows what the deck reports and sends taps; it holds no Spotify login and plays nothing itself. */
(function(){
  var $=function(i){return document.getElementById(i)},room='',s=null,off=0,ac=null,want=null,wantT=0,fails=0,segKey='',heard=0;
  function norm(t){return String(t).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'')}
  function keep(c){room=c;try{localStorage.setItem('sabr:remote',c)}catch(e){}
    /* the code stays in the address, so a Home Screen icon made from this page opens already paired */
    history.replaceState(null,'',location.pathname+'#'+c)}
  function post(b){return fetch('/api/remote',{method:'POST',headers:{'Content-Type':'application/json','x-room':room,'x-as':'phone'},body:JSON.stringify(b)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error);return j})})}
  function msg(h,p,o){o=o||{};$('deck').hidden=true;$('msg').hidden=false;$('mH').textContent=h;$('mP').textContent=p;$('pair').hidden=!o.pair;$('retry').hidden=!o.retry}
  function text(i,t){var e=$(i);if(e.textContent!==t)e.textContent=t}
  function away(){s=null;text('net','Not connected');msg('SABR isn’t open','Open SABR on your computer and put a record on. This remote picks it up by itself.',{retry:true})}

  function paint(){
    if(!s)return;var m=want||s.mode;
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
  function clock(){if(!s||$('deck').hidden)return;var run=s.mode==='playing'&&want!=='stopped'&&want!=='lifted',p=Math.min(s.dur,s.pos+(run?(Date.now()+off-s.at)/1000:0)),x=s.before+p,T=sum(all()),at=s.mode==='done'?T:Math.min(T,(all()===s.all?s.start||0:0)+x);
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
  /* the line is open only while the remote is on screen */
  function start(){if(ac)ac.abort();if(!room||document.hidden)return;ac=new AbortController();listen(ac)}
  document.addEventListener('visibilitychange',function(){if(document.hidden){if(ac)ac.abort();ac=null}else{start();fresh()}});
  /* a Home Screen page is resumed, not reloaded, so an old copy could stay for days: on coming back, reload if the site has a newer one */
  var ver='';
  function stamp(){return Promise.all(['/remote','/remote/app.js'].map(function(u){return fetch(u,{method:'HEAD',cache:'no-store'}).then(function(r){return r.ok?r.headers.get('etag')||'':Promise.reject()})})).then(function(l){return l.join()})}
  function fresh(){stamp().then(function(v){if(ver&&v!==ver)location.reload();ver=v}).catch(function(){})}
  fresh();
  $('retry').onclick=function(){msg('Connecting','Finding your record player.');hello()};
  $('pair').onsubmit=function(e){e.preventDefault();var c=norm($('code').value);if(c.length!==12){$('mP').textContent='The code has 12 characters. It’s on the Phone remote card in SABR.';return}keep(c);msg('Connecting','Finding your record player.');start()};
  function boot(){var h=norm(location.hash),c=h.length===12?h:'';if(!c)try{c=localStorage.getItem('sabr:remote')||''}catch(e){}
    if(c){keep(c);start()}else msg('Connect to SABR','On your computer, open SABR and choose Remote in the sidebar, or Phone remote in the player’s settings. Scan the code there, or type it here.',{pair:true})}
  addEventListener('hashchange',function(){var h=norm(location.hash);if(h.length===12&&h!==room)boot()});
  boot();
})();
