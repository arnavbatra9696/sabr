/* Puts the Swiss hero, album, rules and footer around the app's own shelf. The shelf's markup and code are untouched. */
(async function(){
  /* Dark leads. Light is a choice, and it holds the deck in black; the finish you had comes back with dark. */
  var LIGHT_FINISH='black',root=document.documentElement,shadows=[];
  function finish(){return window.deckFinish?window.deckFinish.current:LIGHT_FINISH}
  function paint(){
    var light=root.dataset.mode==='light',f=finish();
    document.querySelectorAll('.sabrSeg button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.t===root.dataset.mode)});
    shadows.forEach(function(s){s.querySelectorAll('.nav .mode').forEach(function(g){g.dataset.on=root.dataset.mode;g.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.t===root.dataset.mode)})})});
    document.querySelectorAll('.sabrSeg .sg').forEach(function(g){window.segKnob&&segKnob(g)});
    document.querySelectorAll('#finSeg button').forEach(function(b){b.disabled=light&&b.dataset.f!==LIGHT_FINISH;b.setAttribute('aria-pressed',b.dataset.f===f)});
    var l=document.getElementById('finLbl');if(l)l.innerHTML='Finish'+(light?'<small>Black only in light mode</small>':'');
    if(document.getElementById('finSeg')&&window.segKnob)segKnob(document.getElementById('finSeg'));
    shadows.forEach(function(s){
      s.querySelectorAll('.hero .deck').forEach(function(d){d.dataset.f=f;d.querySelectorAll('.plate').forEach(function(i){i.src='/__skin/img/play_persp_'+f+'.webp'});d.querySelector('.plate').alt=(f==='white'?'White':'Black')+' turntable with Love Deluxe by Sade playing'})})}
  function theme(t){
    var was=root.dataset.mode;root.dataset.mode=t;try{localStorage.setItem('sabr:theme',t)}catch(e){}
    setTheme(t==='dark');
    if(window.deckFinish){
      if(t==='light'){if(was!=='light')localStorage.setItem('sabr:finish',finish());if(finish()!==LIGHT_FINISH)deckFinish(LIGHT_FINISH)}
      else if(was==='light')deckFinish(localStorage.getItem('sabr:finish')||'black')}
    paint()}
  /* switching mode wipes up the window like a sleeve being pulled */
  function go(t){if(t===root.dataset.mode)return;
    if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches)return theme(t);
    root.classList.add('wipe');document.startViewTransition(function(){theme(t)}).finished.finally(function(){root.classList.remove('wipe')})}
  window.sabrTheme=theme;window.sabrShadows=shadows;window.sabrGo=function(){};theme(root.dataset.mode);
  /* the 3D deck arrives late: apply the lock again once it is there */
  (function wait(n){if(window.deckFinish){theme(root.dataset.mode)}else if(n)setTimeout(function(){wait(n-1)},200)})(100);
  function seg(id){var d=document.createElement('div');d.className='spSeg sabrSeg';d.innerHTML='<span id="'+id+'">Mode</span><div class="sg" role="group" aria-labelledby="'+id+'"><button type="button" data-t="dark">Dark</button><button type="button" data-t="light">Light</button></div>';
    d.addEventListener('click',function(e){var b=e.target.closest('button');if(b){e.stopPropagation();go(b.dataset.t)}});return d}
  var fr=document.getElementById('finRow');if(fr){fr.before(seg('sabrM1'));fr.addEventListener('click',function(){setTimeout(paint)})}
  document.getElementById('setBtn')&&document.getElementById('setBtn').addEventListener('click',function(){setTimeout(paint)});
  document.querySelector('.rFoot').prepend(seg('sabrM2'));
  var get=function(u){return fetch('/__skin/'+u).then(function(r){return r.text()})};
  var p=await Promise.all([get('index.html'),get('styles.css')]);
  var doc=new DOMParser().parseFromString(p[0],'text/html'),css=p[1].replace(/@import.*\n/,'').replace(/:root\{[^}]*\}/,':host{display:block}').replace(/\nhtml\{/,'\n:host{').replace(/url\(img/g,'url(/__skin/img');
  /* a key drops when pressed, which can leave the pointer just above it: that still counts as a click */
  (function(){var k,r;document.addEventListener('pointerdown',function(e){k=e.target.closest&&e.target.closest('button,.btn');r=k&&k.getBoundingClientRect()},true);
    document.addEventListener('click',function(e){var b=k;k=null;if(!b||!e.isTrusted||!e.detail||b.contains(e.target)||b.disabled||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.top+6)return;e.stopPropagation();e.preventDefault();b.click()},true)})();
  /* the header's mode switch: both choices in view, the filled one is on */
  var MODES='<button type="button" data-t="dark" aria-label="Dark mode" title="Dark mode"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.8 12.4A7.2 7.2 0 0 1 7.6 3.2a7.2 7.2 0 1 0 9.2 9.2Z" fill="currentColor"/></svg></button><button type="button" data-t="light" aria-label="Light mode" title="Light mode"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.6" fill="currentColor"/><path d="M10 1.6v2.6M10 15.8v2.6M1.6 10h2.6M15.8 10h2.6M4.06 4.06 5.9 5.9M14.1 14.1l1.84 1.84M4.06 15.94 5.9 14.1M14.1 5.9l1.84-1.84" stroke="currentColor" stroke-width="1.7" fill="none"/></svg></button>';
  function host(ids,before,after){
    var d=document.createElement('div');d.className='swiss';var s=d.attachShadow({mode:'open'});
    s.innerHTML='<style>'+css+'</style>'+ids.map(function(i){return doc.getElementById(i).outerHTML.replace(/src="img/g,'src="/__skin/img')}).join('');
    before?before.before(d):after.after(d);sabrDraw(s);shadows.push(s);
    s.querySelectorAll('.nav a:last-child').forEach(function(a){var g=document.createElement('div');g.className='mode sabrSeg';g.setAttribute('role','group');g.setAttribute('aria-label','Mode');g.innerHTML=MODES;g.onclick=function(e){var b=e.target.closest('button');b&&go(b.dataset.t)};a.before(g)});
    s.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;var h=a.getAttribute('href');if(h[0]!=='#')return;e.preventDefault();sabrGo(h.slice(1))});
    return s}
  var home=document.getElementById('home');
  host(['hero'],document.getElementById('crates'));
  host(['foot'],null,document.getElementById('foot'));
  host(['page'],document.getElementById('toaster'));var pd=shadows[2].host;pd.id='sabrPage';pd.className='';pd.hidden=true;pd.setAttribute('role','dialog');pd.setAttribute('aria-modal','true');pd.setAttribute('aria-label','SABR');
  var b=document.querySelector('.rBrand span');b.innerHTML='<i data-sabr="word"></i>';sabrDraw(document.querySelector('.rBrand'));
  (function(){var a=document.querySelector('.rFoot>a'),d=document.createElement('div');d.className='rLinks';d.innerHTML='<a href="#you">For you</a><a href="#how">How it plays</a><a href="#log">Your log</a>';d.onclick=function(e){var l=e.target.closest('a');if(l){e.preventDefault();e.stopPropagation();sabrGo(l.hash.slice(1))}};a.replaceWith(d)})();document.title='SABR: The Art of Listening';
  document.querySelectorAll('.gBrand span').forEach(function(e){e.innerHTML='<i data-sabr="word"></i>';sabrDraw(e)});paint();
  document.body.classList.add('swissOn');
  ['pages.js','you.js','motion.js','film.js','remote.js'].forEach(function(f){var ms=document.createElement('script');ms.async=false;ms.src='/__skin/'+f;document.body.appendChild(ms)});
  (function(){var m=document.createElement('script');m.type='module';m.src='/__skin/sound.js';document.body.appendChild(m)})();
  /* the sidebar button and account square belong to the shelf: shown while the crates are on screen, so they never cover the hero, rules or footer */
  new IntersectionObserver(function(e){document.body.classList.toggle('atShelf',e[0].isIntersecting)},{rootMargin:'-45% 0px -45% 0px'}).observe(document.getElementById('crates'));
})();
