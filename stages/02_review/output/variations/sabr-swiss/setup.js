/* The left half of setup (sign-in): one camera move through the record player, one close-up per step.
   Still, it shows a full-size picture that drifts a little. Changing step flies the camera there, and back flies back; changing your mind midway
   turns it round. The frames are drawn by bake-setup.js. They load only for someone who is on the setup screen, after the first picture is up.
   Until a leg has loaded, and always under reduced motion, the pictures cross-fade instead */
(function(){
  var gate=document.getElementById('gate'),col=gate&&gate.querySelector('.gCol');if(!col)return;
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches,DIR='/__skin/setup/',PER=48,LAST=PER*3,FPS=38,PAN=',object-position 1.25s cubic-bezier(.65,0,.35,1)';
  var film=document.createElement('div');film.id='film0';film.setAttribute('aria-hidden','true');
  film.innerHTML='<div class="cam"><canvas width="1000" height="900"></canvas><img alt=""><img alt=""></div><i></i>';
  var cam=film.firstChild,cv=film.querySelector('canvas'),x=cv.getContext('2d'),pics=film.querySelectorAll('img'),top=0;
  var blobs=[],shots=new Map(),pos=0,vel=0,goal=0,raf=0,last=0,drawn=-1,shown=0,begun=false;
  function step(){return Math.max(1,Math.min(4,+col.dataset.step||1))}
  /* grain: one small tile of noise, nudged about */
  (function(){var c=document.createElement('canvas'),n=c.width=c.height=220,g=c.getContext('2d'),d=g.createImageData(n,n);for(var i=0;i<d.data.length;i+=4){var v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);film.lastChild.style.backgroundImage='url('+c.toDataURL()+')'})();
  /* the full-size pictures */
  function pic(n,ms){var a=pics[top],b=pics[top=1-top];shown=n;b.src=DIR+'stop'+n+'.webp';
    return b.decode().catch(function(){}).then(function(){if(shown!==n)return;b.style.transition=a.style.transition='opacity '+ms+'ms linear'+PAN;b.style.zIndex=2;a.style.zIndex=1;b.style.opacity=1;
      setTimeout(function(){if(shown===n){a.style.opacity=0;cv.style.opacity=0}},ms+30) /* the pictures are see-through where there is no deck, so nothing may stay behind them */})}
  function hidePics(){shown=0;cv.style.opacity=1;pics.forEach(function(p){p.style.transition='opacity 140ms linear'+PAN;p.style.opacity=0})}
  /* the flight */
  function name(i){return DIR+String(i).padStart(3,'0')+'.webp'}
  function load(){if(still)return;var from=(step()-1)*PER,q=[];for(var i=0;i<=LAST;i++)q.push(i);
    q.sort(function(a,b){return Math.abs(a-from)-Math.abs(b-from)});var n=0;
    function next(){if(!q.length||gate.hidden)return;var i=q.shift();fetch(name(i)).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){blobs[i]=b;next()},function(){if(n++<8){q.push(i);setTimeout(next,1500)}})}
    for(var k=0;k<5;k++)next()}
  function has(a,b){for(var i=Math.min(a,b);i<=Math.max(a,b);i++)if(!blobs[i])return false;return true}
  /* decoded frames near the camera. One that is let go while it is still decoding is closed when it lands, never put back */
  function bmp(i){if(shots.has(i)||!blobs[i])return;var p=createImageBitmap(blobs[i]);shots.set(i,p);p.then(function(b){shots.get(i)===p?shots.set(i,b):b.close()},function(){shots.get(i)===p&&shots.delete(i)})}
  function drop(i){var b=shots.get(i);shots.delete(i);b.close&&b.close()}
  function draw(i,d){for(var k=0;k<9;k++){var j=i+k*d;if(j>=0&&j<=LAST)bmp(j)}
    shots.forEach(function(b,j){if(Math.abs(j-i)>12)drop(j)});
    var b=shots.get(i);if(!b||b.then)return false;if(drawn!==i){x.globalCompositeOperation='copy';x.drawImage(b,0,0);drawn=i}return true}
  function tick(now){var dt=Math.min(.05,(now-last)/1000);last=now;var d=goal>pos?1:-1,far=Math.abs(goal-pos),want=far<.001?0:d*FPS*(far>PER+1?1.8:1);
    vel+=(want-vel)*Math.min(1,dt*9);if(vel*want>0&&Math.abs(vel)<FPS*.35)vel=d*FPS*.35;
    var p=pos+vel*dt;if((goal-pos)*(goal-p)<=0&&vel*want>=0){p=goal}p=Math.max(0,Math.min(LAST,p));
    if(draw(Math.round(p),vel<0?-1:1)){pos=p;if(!film.dataset.fly){film.dataset.fly=1;hidePics()}}
    if(pos===goal&&drawn===goal){raf=0;vel=0;delete film.dataset.fly;shots.forEach(function(b,j){if(Math.abs(j-goal)>2)drop(j)});return pic(goal/PER+1,320)}
    raf=requestAnimationFrame(tick)}
  function go(){var s=step();gate.dataset.at=s;if(goal===(s-1)*PER)return;goal=(s-1)*PER;
    if(raf)return;                                       /* already flying: it turns or carries on */
    if(!still&&has(pos,goal)){last=performance.now();raf=requestAnimationFrame(tick)}
    else{pos=goal;pic(s,700)}}
  function begin(){if(begun||gate.hidden||innerWidth<900)return;begun=true;goal=pos=(step()-1)*PER;gate.dataset.at=step();gate.prepend(film);
    pic(step(),0).then(function(){film.classList.add('up');(window.requestIdleCallback||setTimeout)(load)})}
  new MutationObserver(go).observe(col,{attributes:true,attributeFilter:['data-step']});
  new MutationObserver(begin).observe(gate,{attributes:true,attributeFilter:['hidden']});addEventListener('resize',begin);
  /* the camera leans a hair towards the pointer */
  if(!still&&matchMedia('(hover:hover)').matches)gate.addEventListener('pointermove',function(e){cam.style.translate=((.5-e.clientX/innerWidth)*14).toFixed(1)+'px '+((.5-e.clientY/innerHeight)*10).toFixed(1)+'px'});
  begin();
})();
