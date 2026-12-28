/* SABR motion. Each move shows something the player does. Nothing is hidden unless this file is running,
   everything rests under reduced motion, and loops stop when they are off screen. */
(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var OUT='cubic-bezier(.16,1,.3,1)',top=sabrShadows[0],foot=sabrShadows[1],page=sabrShadows[2],q=function(r,s){return r.querySelector(s)},qa=function(r,s){return [].slice.call(r.querySelectorAll(s))};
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
    /* after the film the deck is already where it lands, and turning (intro.js) */
    var film=window.sabrLanded;if(film){intro[0].cancel();intro.shift();rate=1;spin.play();spin.playbackRate=1;spin.currentTime=((film.angle()%360+360)%360)*5}
    setTimeout(function(){heroType();intro.forEach(function(a){a.play()});film||setTimeout(ramp,350);
      inView(hero,function(v){if(v===visible)return;visible=v;if(!want)return;v?spin.play():spin.pause()})},film?0:document.getElementById('splash')?380:0)}
  var mo=new MutationObserver(start);mo.observe(document.body,{attributes:true,attributeFilter:['class','data-view']});start();

  /* each house rule acts itself out once, and again when you point at it */
  (function(){var sec=q(page,'.rules'),S=function(x){return '<svg viewBox="0 0 100 '+(100+sabrDepth)+'" aria-hidden="true">'+x+'</svg>'},ic=function(k){return q(sec,'[data-sabr='+k+']')};
    ic('order').innerHTML=S([0,26.25,52.5,78.75].map(function(x){return '<g class="b">'+sabrSolid('M'+x+' 0H'+(x+21.25)+'V100H'+x+'Z')+'</g>'}).join(''));
    ic('hold').innerHTML=S(sabrSolid('M0 0H100V100H0Z')+'<rect y="47.5" width="50" height="5" style="fill:var(--pop)"/>');
    ic('run').innerHTML=S(sabrWalls('M50 0A50 50 0 1 1 50 100A50 50 0 1 1 50 0ZM50 22A28 28 0 1 0 50 78A28 28 0 1 0 50 22ZM50 38A12 12 0 1 1 50 62A12 12 0 1 1 50 38Z')+'<g class="r"><path fill="currentColor" fill-rule="evenodd" d="M50 0A50 50 0 1 1 50 100A50 50 0 1 1 50 0ZM50 22A28 28 0 1 0 50 78A28 28 0 1 0 50 22ZM50 38A12 12 0 1 1 50 62A12 12 0 1 1 50 38Z"/><rect x="47.5" y="-1" width="5" height="24" style="fill:var(--pop)"/></g>');
    /* the record that turns over is a real disc: its two faces with an edge between them, tipped back like something lying on a table */
    var F=q(ic('flip'),'svg>path:last-child').getAttribute('d'),N=11;ic('flip').innerHTML='<div class="coin"><div>'+Array.from({length:N},function(_,i){return '<svg viewBox="0 0 100 100" aria-hidden="true" style="transform:translateZ('+((i/(N-1)-.5)*.26).toFixed(3)+'em)"><path fill-rule="evenodd" d="'+F+'" style="fill:'+(i%(N-1)?'var(--w1)':'currentColor')+'"/></svg>'}).join('')+'</div></div>';
    var turn=0,flip=q(ic('flip'),'.coin>div'),run=q(ic('run'),'.r').animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:3600,iterations:Infinity});q(ic('run'),'.r').style.transformOrigin='50px 50px';run.pause();
    var act={
      order:function(){qa(ic('order'),'.b').forEach(function(r,i){r.style.transformOrigin='0 '+(100+sabrDepth)+'px';r.animate([{transform:'scaleY(0)'},{transform:'none'}],{duration:520,delay:i*260,easing:OUT,fill:'backwards'})})},
      hold:function(){q(ic('hold'),'rect').animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:2000,easing:'linear'})},
      flip:function(){var a=turn;turn+=180;flip.animate([{transform:'rotateY('+a+'deg)'},{transform:'rotateY('+turn+'deg)'}],{duration:900,easing:'cubic-bezier(.65,0,.2,1)',fill:'forwards'})},
      run:function(){run.play()}};
    var K=['order','flip','hold','run'],done=[];
    qa(sec,'li').forEach(function(li,i){var t=0;li.addEventListener('pointerenter',function(){var n=Date.now();if(!done[i]||n-t<(K[i]==='hold'?2000:1300))return;t=n;act[K[i]]()});
      seen(li,function(){act[K[i]]();setTimeout(function(){done[i]=true},1300);if(K[i]==='run')inView(li,function(v){v?run.play():run.pause()})},.55)})})();

  /* shelf: titles rise, then the crate deals its sleeves out of one stack. Waits for the covers of crates that load late */
  qa(document,'.crateSec').forEach(function(sec){var type=lines(q(sec,'h2')),cr=q(sec,'.crate');sec.classList.add('undealt');
    seen(q(sec,'.crateHead'),type,.5);
    var near=false,dealt=false;function deal(){if(dealt||!near||!q(cr,'.rec'))return;dealt=true;w.disconnect();
      requestAnimationFrame(function(){requestAnimationFrame(function(){sec.classList.add('dealing');sec.classList.remove('undealt');setTimeout(function(){sec.classList.remove('dealing')},1500)})})}
    var w=new MutationObserver(deal);w.observe(cr,{childList:true,subtree:true});
    if(sec.classList.contains('isEmpty'))new MutationObserver(function(){if(!sec.classList.contains('isEmpty')){near=true;deal()}}).observe(sec,{attributes:true,attributeFilter:['class']});
    seen(cr,function(){near=true;setTimeout(deal,150)},.35)});

  /* footer: S, A, B, R stand up one after another */
  (function(){var type=lines(q(foot,'h2')),P=qa(foot,'.word .l').map(function(p,i){var a=p.animate([{transform:'translateY(250px)'},{transform:'none'}],{duration:1100,delay:i*110,easing:OUT,fill:'backwards'});a.pause();return a});
    seen(q(foot,'h2'),type,.4);seen(q(foot,'.word'),function(){P.forEach(function(a){a.play()})},.3)})();
})();
