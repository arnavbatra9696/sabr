/* Puts the Swiss hero, album, rules and footer around the app's own shelf. The shelf's markup and code are untouched. */
(async function(){
  /* Dark leads. Light is a choice, and it holds the deck in black; the finish you had comes back with dark. */
  var LIGHT_FINISH='black',root=document.documentElement,shadows=[];
  function finish(){return window.deckFinish?window.deckFinish.current:LIGHT_FINISH}
  function paint(){
    var light=root.dataset.mode==='light',f=finish();
    document.querySelectorAll('.sabrSeg button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.t===root.dataset.mode)});
    shadows.forEach(function(s){s.querySelectorAll('.nav .mode').forEach(function(g){g.set&&g.set(root.dataset.mode);g.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.t===root.dataset.mode)})})});
    document.querySelectorAll('.sabrSeg .sg').forEach(function(g){g.set&&g.set(root.dataset.mode)});
    document.querySelectorAll('#finSeg button').forEach(function(b){b.disabled=light&&b.dataset.f!==LIGHT_FINISH;b.setAttribute('aria-pressed',b.dataset.f===f)});
    var l=document.getElementById('finLbl');if(l)l.innerHTML='Finish'+(light?'<small>Black only in light mode</small>':'');
    if(document.getElementById('finSeg')&&window.segKnob)segKnob(document.getElementById('finSeg'));
    shadows.forEach(function(s){
      s.querySelectorAll('.hero .deck').forEach(function(d){d.dataset.f=f;d.querySelectorAll('.plate').forEach(function(i){i.src='/__skin/img/play_persp_'+f+'.webp'});d.querySelector('.plate').alt=(f==='white'?'White':'Black')+' turntable playing SABR’s own record'})})}
  function theme(t){
    var was=root.dataset.mode;root.dataset.mode=t;try{localStorage.setItem('sabr:theme',t)}catch(e){}
    setTheme(t==='dark');
    if(window.deckFinish){
      if(t==='light'){if(was!=='light')localStorage.setItem('sabr:finish',finish());if(finish()!==LIGHT_FINISH)deckFinish(LIGHT_FINISH)}
      else if(was==='light')deckFinish(localStorage.getItem('sabr:finish')||'black')}
    paint()}
  /* switching mode wipes up the window like a sleeve being pulled */
  var wiped=-1e3,wiping=null;
  function go(t){if(t===root.dataset.mode)return;
    if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches)return theme(t);
    root.classList.add('wipe');var w=wiping=document.startViewTransition(function(){theme(t)});w.finished.finally(function(){if(wiping!==w)return;wiping=null;root.classList.remove('wipe');wiped=performance.now()})}
  /* while it wipes, the browser gives every click to the page itself: finish the wipe at once, then pass the click on to what is really there */
  addEventListener('click',function(e){if(e.target!==root||!e.isTrusted||!wiping&&performance.now()-wiped>150)return;
    var over=wiping?wiping.finished:Promise.resolve();wiping&&wiping.skipTransition();over.finally(function(){var n=document.elementFromPoint(e.clientX,e.clientY),m;while(n&&n.shadowRoot&&(m=n.shadowRoot.elementFromPoint(e.clientX,e.clientY))&&m!==n)n=m;n&&n!==root&&n.click&&n.click()})},true);
  var MODE={get:function(){return root.dataset.mode},go:go,cue:'flick'};
  window.sabrTheme=theme;window.sabrShadows=shadows;window.sabrGo=function(){};theme(root.dataset.mode);
  /* the 3D deck arrives late: apply the lock again once it is there */
  (function wait(n){if(window.deckFinish){theme(root.dataset.mode)}else if(n)setTimeout(function(){wait(n-1)},200)})(100);
  function seg(id){var d=document.createElement('div');d.className='spSeg sabrSeg';d.innerHTML='<span id="'+id+'">Mode</span><div class="sg" role="group" aria-labelledby="'+id+'"><button type="button" data-t="dark">Dark</button><button type="button" data-t="light">Light</button></div>';
    d.addEventListener('click',function(e){e.stopPropagation()});toggle(d.querySelector('.sg'),{words:true,get:MODE.get,go:go,cue:'flick'});return d}
  var fr=document.getElementById('finRow');if(fr){fr.before(seg('sabrM1'));fr.addEventListener('click',function(){setTimeout(paint)})}
  document.getElementById('setBtn')&&document.getElementById('setBtn').addEventListener('click',function(){setTimeout(paint)});
  document.querySelector('.rFoot').prepend(seg('sabrM2'));
  /* one dropped request used to cost the whole visit its hero, menu and footer: now it is asked for again, three times */
  var again=function(f,n){return f().catch(function(e){if(!n)throw e;return new Promise(function(r){setTimeout(r,2400/n)}).then(function(){return again(f,n-1)})})};
  var get=function(u){return again(function(){return fetch('/__skin/'+u).then(function(r){if(!r.ok)throw new Error(u+' '+r.status);return r.text()})},3)};
  var p=await Promise.all([get('index.html'),get('styles.css')]);
  var doc=new DOMParser().parseFromString(p[0],'text/html'),css=p[1].replace(/@import.*\n/,'').replace(/:root\{[^}]*\}/,':host{display:block}').replace(/\nhtml\{/,'\n:host{').replace(/url\(img/g,'url(/__skin/img');
  /* a key drops when pressed, which can leave the pointer just above it: that still counts as a click */
  (function(){var k,r;document.addEventListener('pointerdown',function(e){k=e.target.closest&&e.target.closest('button,.btn');r=k&&k.getBoundingClientRect()},true);
    document.addEventListener('click',function(e){var b=k;k=null;if(!b||!e.isTrusted||!e.detail||b.contains(e.target)||b.disabled||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.top+6)return;e.stopPropagation();e.preventDefault();b.click()},true)})();
  /* the header's mode switch: both choices in view, the filled one is on */
  var MODES='<button type="button" data-t="dark" aria-label="Dark mode" title="Dark mode"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.8 12.4A7.2 7.2 0 0 1 7.6 3.2a7.2 7.2 0 1 0 9.2 9.2Z" fill="currentColor"/></svg></button><button type="button" data-t="light" aria-label="Light mode" title="Light mode"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.6" fill="currentColor"/><path d="M10 1.6v2.6M10 15.8v2.6M1.6 10h2.6M15.8 10h2.6M4.06 4.06 5.9 5.9M14.1 14.1l1.84 1.84M4.06 15.94 5.9 14.1M14.1 5.9l1.84-1.84" stroke="currentColor" stroke-width="1.7" fill="none"/></svg></button>';
  /* it works like the real thing: the key goes down under the pointer, crosses with a snap past the middle, knocks against its stop
     and comes back up. Only then does the page change, because the wipe would hide the key. It can be dragged too.
     --x is where the key is (0 dark, 1 light), --z how far it is pressed */
  function toggle(g,o){
    var W=38,B=[].slice.call(g.querySelectorAll('button')),val=function(b){return b.dataset.t||b.dataset.s},V=B.map(val),x=V.indexOf(o.get()),P=null,v=0,to=x,z=0,zt=0,hit=true,raf=0,last=0,down=null,skip=false,timer,calm=matchMedia('(prefers-reduced-motion: reduce)');
    var k=document.createElement('em');k.className='key';k.setAttribute('aria-hidden','true');k.innerHTML='<span>'+B.map(function(b){return '<b>'+b.innerHTML+'</b>'}).join('')+'</span>';g.classList.add('sw');g.append(k);
    /* the header's halves are a fixed size; words are as wide as they are, so there the key changes width on the way */
    function fit(){if(!o.words||!B[0].offsetWidth)return;P=B.map(function(b,i){var p=[b.offsetLeft,b.offsetWidth];k.firstChild.children[i].style.cssText='left:'+p[0]+'px;width:'+p[1]+'px';return p});W=P[1][0]-P[0][0]||38;k.style.top=B[0].offsetTop+'px';k.style.height=B[0].offsetHeight+'px'}
    if(o.words)new ResizeObserver(function(){fit();draw()}).observe(g);
    function draw(){if(P){var l=P[0][0]+(P[1][0]-P[0][0])*x;k.style.setProperty('--l',l.toFixed(2)+'px');k.style.width=(P[0][1]+(P[1][1]-P[0][1])*x).toFixed(2)+'px'}g.style.setProperty('--x',x.toFixed(4));g.style.setProperty('--z',z.toFixed(3))}
    function wake(){if(!raf){last=performance.now();raf=requestAnimationFrame(step)}}
    function land(speed){hit=true;zt=down?1:0;if(speed<2)return;window.sabrCue&&sabrCue(o.cue);
      g.animate([{translate:'0 0'},{translate:(to?1.5:-1.5)+'px 0',offset:.3},{translate:'0 0'}],{duration:130,easing:'ease-out'})}
    function step(t){raf=0;var d=Math.min(.034,(t-last)/1000);last=t;
      for(var n=Math.max(1,Math.ceil(d/.004)),i=0,h=d/n;i<n;i++){
        if(!(down&&down.drag)){v+=(170*(to-x)-(hit?16:5)*v)*h;x+=v*h;if((to&&x>=1)||(!to&&x<=0)){var s=Math.abs(v);x=to;v*=-.09;if(!hit)land(s)}}
        z+=(zt-z)*(1-Math.exp(-h/(zt>z?.018:.034)))}
      if(!(down&&down.drag)&&Math.abs(v)<.02&&Math.abs(x-to)<.002){x=to;v=0}if(Math.abs(z-zt)<.004)z=zt;
      draw();if(v||x!==to&&!(down&&down.drag)||z!==zt)wake()}
    function flick(t){clearTimeout(timer);if(calm.matches){o.go(t);return}
      to=V.indexOf(t);hit=false;zt=1;wake();
      (function wait(){timer=setTimeout(function(){hit&&!down?timer=setTimeout(function(){o.go(t)},70):wait()},16)})()}
    g.set=function(t){if(hit&&!down){to=x=V.indexOf(t);v=0;fit();draw()}};
    g.addEventListener('pointerdown',function(e){if(e.button)return;var b=e.target.closest('button');skip=false;down={id:e.pointerId,at:e.clientX,from:x,drag:false};if(calm.matches)return;zt=1;
      /* pressing the far side takes up the slack: the key leans that way before it goes */
      if(b&&hit){var s=B.indexOf(b);if(s!==to)x+=(s-x)*.07}wake()});
    g.addEventListener('pointermove',function(e){if(!down||e.pointerId!==down.id)return;var m=(e.clientX-down.at)/W;if(!down.drag){if(Math.abs(m)<.12||calm.matches)return;down.drag=true;hit=false;clearTimeout(timer);g.setPointerCapture(e.pointerId)}
      var p=Math.max(0,Math.min(1,down.from+m));x=p-.1*Math.sin(p*Math.PI*2);v=0;draw()});
    function up(e){if(!down||e.pointerId!==down.id)return;var d=down;down=null;if(d.drag){skip=true;setTimeout(function(){skip=false});flick(e.type==='pointerup'?V[x>.5?1:0]:o.get())}else if(hit){zt=0;wake()}}
    addEventListener('pointerup',up);addEventListener('pointercancel',up);
    g.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||skip)return;if(val(b)===o.get()&&hit)return;flick(val(b))});
    fit();draw()}
  window.sabrSwitch=toggle;
  function host(ids,before,after){
    var d=document.createElement('div');d.className='swiss';var s=d.attachShadow({mode:'open'});
    s.innerHTML='<style>'+css+'</style>'+ids.map(function(i){return doc.getElementById(i).outerHTML.replace(/src="img/g,'src="/__skin/img')}).join('');
    before?before.before(d):after.after(d);sabrDraw(s);shadows.push(s);
    s.querySelectorAll('.nav .tools').forEach(function(a){var g=document.createElement('div');g.className='mode sabrSeg';g.setAttribute('role','group');g.setAttribute('aria-label','Mode');g.innerHTML=MODES;toggle(g,MODE);a.prepend(g)});
    /* Enter and Space belong to the button or link in focus; the shelf's shortcuts would take them, as they can't see inside this part */
    s.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.closest('button,a'))e.stopPropagation()});
    s.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;var h=a.getAttribute('href');if(h[0]!=='#')return;e.preventDefault();sabrGo(h.slice(1))});
    return s}
  var home=document.getElementById('home');
  host(['hero'],document.getElementById('crates'));
  host(['foot'],null,document.getElementById('foot'));
  host(['page'],document.getElementById('toaster'));var pd=shadows[2].host;pd.id='sabrPage';pd.className='';pd.hidden=true;pd.setAttribute('role','dialog');pd.setAttribute('aria-modal','true');pd.setAttribute('aria-label','SABR');
  var b=document.querySelector('.rBrand span');b.innerHTML='<i data-sabr="word"></i>';sabrDraw(document.querySelector('.rBrand'));
  (function(){var a=document.querySelector('.rFoot>a'),d=document.createElement('div');d.className='rLinks';d.innerHTML='<a href="#you">For You</a>';d.onclick=function(e){var l=e.target.closest('a');if(l){e.preventDefault();e.stopPropagation();sabrGo(l.hash.slice(1))}};a.replaceWith(d);
    /* your name is the way to Your log, where the level, XP and logging out are */
    var r=document.getElementById('rAcct'),b=document.createElement('button');b.type='button';b.className='rGo';b.setAttribute('aria-label','Your Log');b.onclick=function(e){e.stopPropagation();sabrGo('log')};r.append(b)})();document.title='SABR: A Turntable in Your Browser';
  (function(){var g=document.getElementById('gate'),p=document.createElement('p');p.className='gTag';p.setAttribute('aria-hidden','true');p.textContent='The Art of Listening';g.append(p)})();
  document.querySelectorAll('.gBrand span').forEach(function(e){e.innerHTML='<i data-sabr="word"></i>';sabrDraw(e)});paint();
  document.body.classList.add('swissOn');
  /* fetched together, run in this order, and one that fails is fetched again, because the later ones use the earlier */
  var parts=['pages.js','you.js','motion.js','film.js','remote.js','kern.js'];parts.forEach(function(f){var l=document.createElement('link');l.rel='preload';l.as='script';l.href='/__skin/'+f;document.head.appendChild(l)});
  parts.reduce(function(p,f){return p.then(function(){return again(function(){return new Promise(function(ok,no){var ms=document.createElement('script');ms.src='/__skin/'+f;ms.onload=ok;ms.onerror=function(){ms.remove();no(new Error(f))};document.body.appendChild(ms)})},3)}).catch(function(e){console.warn('skin',e.message)})},Promise.resolve());
  (function(){var m=document.createElement('script');m.type='module';m.src='/__skin/sound.js';document.body.appendChild(m)})();
  /* the sidebar button and account square belong to the shelf: shown while the crates are on screen, so they never cover the hero, rules or footer */
  new IntersectionObserver(function(e){document.body.classList.toggle('atShelf',e[0].isIntersecting)},{rootMargin:'-45% 0px -45% 0px'}).observe(document.getElementById('crates'));
})();
