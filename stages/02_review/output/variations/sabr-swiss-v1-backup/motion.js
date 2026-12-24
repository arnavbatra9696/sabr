/* SABR motion. Each move shows something the player does. Nothing is hidden unless this file is running,
   everything rests under reduced motion, and loops stop when they are off screen. */
(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var OUT='cubic-bezier(.16,1,.3,1)',top=sabrShadows[0],foot=sabrShadows[1],q=function(r,s){return r.querySelector(s)},qa=function(r,s){return [].slice.call(r.querySelectorAll(s))};
  function seen(el,fn,amount){var io=new IntersectionObserver(function(e){if(e.some(function(x){return x.isIntersecting})){io.disconnect();fn()}},{threshold:amount||.35});io.observe(el)}
  function inView(el,fn){new IntersectionObserver(function(e){fn(e[e.length-1].isIntersecting)},{threshold:.05}).observe(el)}

  /* type: split at the line breaks, hide each line under its own edge, raise them in order */
  function lines(h){var parts=h.innerHTML.split(/<br\s*\/?>/i);h.innerHTML=parts.map(function(t){return '<span class="ln"><span>'+t+'</span></span>'}).join('');
    var L=qa(h,'.ln>span').map(function(s,i){var a=s.animate([{transform:'translateY(118%)'},{transform:'none'}],{duration:950,delay:i*90,easing:OUT,fill:'backwards'});a.pause();return a});
    return function(){L.forEach(function(a){a.play()})}}

  /* hero: the deck slides in and the record spins up to 33 1/3. Click the record to stop or start it */
  var hero=q(top,'.hero'),deck=q(hero,'.deck'),spin=q(hero,'.lab img').animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:1800,iterations:Infinity});
  spin.pause();var want=true,visible=true,rate=0,raf=0;
  function ramp(){cancelAnimationFrame(raf);var from=rate,to=want?1:0,t0=performance.now(),ms=want?1100:1600;if(want)spin.play();
    (function f(now){var k=Math.min(1,Math.max(0,(now-t0)/ms));rate=from+(to-from)*(1-Math.pow(1-k,2));spin.playbackRate=Math.max(.0001,rate);if(k<1)raf=requestAnimationFrame(f);else if(!to)spin.pause()})(t0)}
  var pb=q(hero,'.platter');pb.addEventListener('click',function(){want=!want;pb.setAttribute('aria-label',want?'Stop the record':'Start the record');ramp()});
  var heroType=lines(q(hero,'h1')),intro=[deck.animate([{transform:'translateY(42%)'},{transform:'none'}],{duration:1300,delay:120,easing:OUT,fill:'backwards'})]
    .concat(qa(hero,'.say>*').map(function(e,i){return e.animate([{transform:'translateY(28px)',opacity:0},{transform:'none',opacity:1}],{duration:700,delay:420+i*80,easing:OUT,fill:'backwards'})}));
  intro.forEach(function(a){a.pause()});
  var started=false;
  function start(){if(started||document.body.classList.contains('splashing')||document.body.dataset.view!=='home')return;started=true;mo.disconnect();
    setTimeout(function(){heroType();intro.forEach(function(a){a.play()});setTimeout(ramp,350);
      inView(hero,function(v){if(v===visible)return;visible=v;if(!want)return;v?spin.play():spin.pause()})},document.getElementById('splash')?380:0)}
  var mo=new MutationObserver(start);mo.observe(document.body,{attributes:true,attributeFilter:['class','data-view']});start();

  /* the album plays through at 170 times speed: side A, a pause for the flip, side B */
  (function(){var sec=q(top,'.album'),bars=qa(sec,'.bars li'),D=[440466,309200,228293,218000,350000,332133,273226,324666,264360],sum=D.reduce(function(a,b){return a+b}),SPEED=sum/16000,FLIP=1100;
    var A=D.slice(0,4).reduce(function(a,b){return a+b});
    bars.forEach(function(li){var f=document.createElement('div');f.className='fill';f.setAttribute('aria-hidden','true');f.innerHTML=li.innerHTML;f.style.background=li.style.background;li.classList.add('t');li.appendChild(f)});
    var c=document.createElement('div');c.className='clock';c.innerHTML='<span class="s">Side A</span><span class="m">0:00</span><button type="button">Pause</button>';sec.appendChild(c);
    var s=q(c,'.s'),m=q(c,'.m'),b=q(c,'button'),pos=0,hold=0,last=0,play=false,on=false,done=false,id=0;
    function mmss(x){x=Math.round(x/1000);return (x/60|0)+':'+('0'+x%60).slice(-2)}
    function draw(){var t=pos;bars.forEach(function(li,i){var p=Math.max(0,Math.min(1,t/D[i]));t-=D[i];li.lastChild.style.setProperty('--p',(p*100).toFixed(2)+'%')});
      m.textContent=mmss(pos);s.textContent=done?'Side B, finished':hold>0?'Flip the record':pos<A?'Side A':'Side B'}
    function tick(now){var dt=Math.min(50,now-last);last=now;if(hold>0)hold-=dt;else{var n=pos+dt*SPEED;if(pos<A&&n>=A){n=A;hold=FLIP}pos=Math.min(sum,n);if(pos>=sum){done=true;play=false;b.textContent='Play again'}}
      draw();id=play&&on?requestAnimationFrame(tick):0}
    function run(){if(play&&on&&!id){last=performance.now();id=requestAnimationFrame(tick)}}
    b.addEventListener('click',function(){if(done){done=false;pos=0;hold=0;play=true}else play=!play;b.textContent=play?'Pause':'Play';run()});
    var up=bars.map(function(li,i){var a=li.animate([{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0)'}],{duration:800,delay:i*55,easing:OUT,fill:'backwards'});a.pause();return a}),type=lines(q(sec,'h2'));
    draw();seen(sec,function(){type();up.forEach(function(a){a.play()});setTimeout(function(){play=true;run()},900)},.4);
    inView(sec,function(v){on=v;run()})})();

  /* each house rule acts itself out once, and again when you point at it */
  (function(){var sec=q(top,'.rules'),S=function(x){return '<svg viewBox="0 0 100 100" aria-hidden="true">'+x+'</svg>'},ic=function(k){return q(sec,'[data-sabr='+k+']')};
    ic('order').innerHTML=S([0,26.25,52.5,78.75].map(function(x){return '<rect x="'+x+'" width="21.25" height="100" fill="currentColor"/>'}).join(''));
    ic('hold').innerHTML=S('<rect width="100" height="100" fill="currentColor"/><rect y="47.5" width="50" height="5" style="fill:var(--chalk)"/>');
    ic('run').innerHTML=S('<g><path fill="currentColor" fill-rule="evenodd" d="M50 0A50 50 0 1 1 50 100A50 50 0 1 1 50 0ZM50 22A28 28 0 1 0 50 78A28 28 0 1 0 50 22ZM50 38A12 12 0 1 1 50 62A12 12 0 1 1 50 38Z"/><rect x="47.5" y="-1" width="5" height="24" style="fill:var(--chalk)"/></g>');
    var turn=0,flip=q(ic('flip'),'svg'),run=q(ic('run'),'g').animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:3600,iterations:Infinity});q(ic('run'),'g').style.transformOrigin='50px 50px';run.pause();
    var act={
      order:function(){qa(ic('order'),'rect').forEach(function(r,i){r.style.transformOrigin='0 100px';r.animate([{transform:'scaleY(0)'},{transform:'none'}],{duration:520,delay:i*260,easing:OUT,fill:'backwards'})})},
      hold:function(){qa(ic('hold'),'rect')[1].animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:2000,easing:'linear'})},
      flip:function(){var a=turn;turn+=180;flip.animate([{transform:'perspective(400px) rotateY('+a+'deg)'},{transform:'perspective(400px) rotateY('+turn+'deg)'}],{duration:900,easing:'cubic-bezier(.65,0,.2,1)',fill:'forwards'})},
      run:function(){run.play()}};
    var type=lines(q(sec,'h2')),K=['order','hold','flip','run'],ready=false;
    qa(sec,'li').forEach(function(li,i){var t=0;li.addEventListener('pointerenter',function(){var n=Date.now();if(!ready||n-t<(K[i]==='hold'?2000:1300))return;t=n;act[K[i]]()})});
    seen(sec,function(){type();K.forEach(function(k,i){setTimeout(act[k],250+i*350)});setTimeout(function(){ready=true},2600);
      inView(sec,function(v){v?run.play():run.pause()})},.4)})();

  /* shelf: titles rise, then the crate deals its sleeves out of one stack. Waits for the covers of crates that load late */
  qa(document,'.crateSec').forEach(function(sec){var type=lines(q(sec,'h2')),cr=q(sec,'.crate');sec.classList.add('undealt');
    seen(q(sec,'.crateHead'),type,.5);
    var near=false,dealt=false;function deal(){if(dealt||!near||!q(cr,'.rec'))return;dealt=true;w.disconnect();
      requestAnimationFrame(function(){requestAnimationFrame(function(){sec.classList.add('dealing');sec.classList.remove('undealt');setTimeout(function(){sec.classList.remove('dealing')},1500)})})}
    var w=new MutationObserver(deal);w.observe(cr,{childList:true,subtree:true});
    if(sec.classList.contains('isEmpty'))new MutationObserver(function(){if(!sec.classList.contains('isEmpty')){near=true;deal()}}).observe(sec,{attributes:true,attributeFilter:['class']});
    seen(cr,function(){near=true;setTimeout(deal,150)},.35)});

  /* footer: S, A, B, R stand up one after another */
  (function(){var type=lines(q(foot,'h2')),P=qa(foot,'.word path').map(function(p,i){var x=i*105;var a=p.animate([{transform:'translate('+x+'px,104px)'},{transform:'translate('+x+'px,0px)'}],{duration:1100,delay:i*110,easing:OUT,fill:'backwards'});a.pause();return a});
    seen(q(foot,'h2'),type,.4);seen(q(foot,'.word'),function(){P.forEach(function(a){a.play()})},.3)})();
})();
