/* Puts the Swiss hero, album, rules and footer around the app's own shelf. The shelf's markup and code are untouched. */
(async function(){
  /* Dark leads. Light is a choice, and it holds the deck in black; the finish you had comes back with dark. */
  var LIGHT_FINISH='black',root=document.documentElement,shadows=[];
  function finish(){return window.deckFinish?window.deckFinish.current:LIGHT_FINISH}
  function paint(){
    var light=root.dataset.mode==='light',f=finish();
    document.querySelectorAll('.sabrSeg button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.t===root.dataset.mode)});
    document.querySelectorAll('.sabrSeg .sg').forEach(function(g){window.segKnob&&segKnob(g)});
    document.querySelectorAll('#finSeg button').forEach(function(b){b.disabled=light&&b.dataset.f!==LIGHT_FINISH;b.setAttribute('aria-pressed',b.dataset.f===f)});
    var l=document.getElementById('finLbl');if(l)l.innerHTML='Finish'+(light?'<small>Black only in light mode</small>':'');
    if(document.getElementById('finSeg')&&window.segKnob)segKnob(document.getElementById('finSeg'));
    shadows.forEach(function(s){s.querySelectorAll('[data-theme-btn]').forEach(function(b){b.textContent=light?'Dark mode':'Light mode'});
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
  function host(ids,before,after){
    var d=document.createElement('div');d.className='swiss';var s=d.attachShadow({mode:'open'});
    s.innerHTML='<style>'+css+'</style>'+ids.map(function(i){return doc.getElementById(i).outerHTML.replace(/src="img/g,'src="/__skin/img')}).join('');
    before?before.before(d):after.after(d);sabrDraw(s);shadows.push(s);
    s.querySelectorAll('.nav a:last-child').forEach(function(a){var b=document.createElement('button');b.type='button';b.dataset.themeBtn='';b.onclick=function(){go(root.dataset.mode==='dark'?'light':'dark')};a.before(b)});
    s.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;var h=a.getAttribute('href');if(h[0]!=='#')return;e.preventDefault();sabrGo(h.slice(1))});
    return s}
  var home=document.getElementById('home');
  host(['hero'],document.getElementById('crates'));shadows[0].host.classList.add('whole');
  host(['foot'],null,document.getElementById('foot'));
  host(['page'],document.getElementById('toaster'));var pd=shadows[2].host;pd.id='sabrPage';pd.className='';pd.hidden=true;pd.setAttribute('role','dialog');pd.setAttribute('aria-modal','true');pd.setAttribute('aria-label','SABR');
  var b=document.querySelector('.rBrand span');b.innerHTML='<i data-sabr="word"></i>';sabrDraw(document.querySelector('.rBrand'));
  (function(){var a=document.querySelector('.rFoot>a'),d=document.createElement('div');d.className='rLinks';d.innerHTML='<a href="#how">How it plays</a><a href="#log">Your log</a>';d.onclick=function(e){var l=e.target.closest('a');if(l){e.preventDefault();e.stopPropagation();sabrGo(l.hash.slice(1))}};a.replaceWith(d)})();document.title='SABR: The Art of Listening';
  document.querySelectorAll('.gBrand span').forEach(function(e){e.innerHTML='<i data-sabr="word"></i>';sabrDraw(e)});paint();
  document.body.classList.add('swissOn');
  ['pages.js','motion.js','remote.js'].forEach(function(f){var ms=document.createElement('script');ms.async=false;ms.src='/__skin/'+f;document.body.appendChild(ms)});
  (function(){var m=document.createElement('script');m.type='module';m.src='/__skin/sound.js';document.body.appendChild(m)})();
  /* the sidebar button and account square belong to the shelf: shown while the crates are on screen, so they never cover the hero, rules or footer */
  new IntersectionObserver(function(e){document.body.classList.toggle('atShelf',e[0].isIntersecting)},{rootMargin:'-45% 0px -45% 0px'}).observe(document.getElementById('crates'));
})();
