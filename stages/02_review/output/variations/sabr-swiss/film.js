/* The setup screen's camera move, again: here the scroll drives it. How it plays flies one close-up per house rule; the footer brings the needle in.
   A film loads its own legs only, once it is nearly on screen. Until they are in, and always under reduced motion, the close-ups cross-fade */
(function(){
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches,DIR='/__skin/setup/',PER=48,foot=sabrShadows[1],page=sabrShadows[2],blobs=[],asked=[],CROP=[42,74,68,36];
  var grain=(function(){var c=document.createElement('canvas'),n=c.width=c.height=220,g=c.getContext('2d'),d=g.createImageData(n,n);for(var i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.random()*255;d.data[i+3]=255}g.putImageData(d,0,0);return 'url('+c.toDataURL()+')'})();
  function load(a,b){var q=[],n=0;for(var i=a;i<=b;i++)if(!asked[i]){asked[i]=1;q.push(i)}
    function next(){if(!q.length)return;var i=q.shift();fetch(DIR+String(i).padStart(3,'0')+'.webp').then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){blobs[i]=b;next()},function(){if(n++<8){q.push(i);setTimeout(next,1500)}else asked[i]=0})}
    for(var k=0;k<5;k++)next()}
  /* where() gives the place in the move, 0 to 144; scroller is what scrolls */
  function film(box,first,last,scroller,where){
    box.innerHTML='<div class="cam"><canvas width="1000" height="900"></canvas></div><i></i>';box.lastChild.style.backgroundImage=grain;
    var cv=box.querySelector('canvas'),x=cv.getContext('2d'),pics={},shots=new Map(),A=(first-1)*PER,B=(last-1)*PER,pos=A,on=false,near=false,raf=0,t0=0,drawn=-1,up=0,hush=0;
    function pic(n){if(up===n)return;up=n;clearTimeout(hush);for(var k in pics)pics[k].style.opacity=+k===n?1:0;box.dataset.at=n||'';
      if(n)hush=setTimeout(function(){cv.style.opacity=0},360);else cv.style.opacity=1}
    function bmp(i){if(shots.has(i)||!blobs[i])return;var p=createImageBitmap(blobs[i]);shots.set(i,p);p.then(function(b){shots.get(i)===p?shots.set(i,b):b.close();kick()},function(){shots.get(i)===p&&shots.delete(i)})}
    function drop(i){var b=shots.get(i);shots.delete(i);b.close&&b.close()}
    function draw(i,d){for(var k=0;k<8;k++){var j=i+k*d;if(j>=A&&j<=B)bmp(j)}shots.forEach(function(b,j){if(Math.abs(j-i)>12)drop(j)});
      var b=shots.get(i);if(!b||b.then)return false;if(drawn!==i){x.globalCompositeOperation='copy';x.drawImage(b,0,0);drawn=i}return true}
    function tick(now){raf=0;if(!on)return;var goal=Math.max(A,Math.min(B,where())),dt=Math.min(.05,(now-t0)/1000);t0=now;
      if(still||!blobs[Math.round(pos)]||!blobs[Math.round(goal)]){pos=goal;crop();return pic(Math.round(goal/PER)+1)}
      var p=pos+(goal-pos)*(1-Math.exp(-dt*8));if(Math.abs(goal-p)<.3)p=goal;
      var rest=p===goal&&goal%PER===0;
      if(draw(Math.round(p),goal<p?-1:1)){pos=p;crop();pic(rest?goal/PER+1:0)}
      if(pos!==goal)raf=requestAnimationFrame(tick)}
    /* in a tall window the crop follows the subject */
    function crop(){var k=pos/PER,i=Math.min(2,k|0);box.style.setProperty('--crop',(CROP[i]+(CROP[i+1]-CROP[i])*(k-i)).toFixed(1)+'%')}
    function kick(){if(on&&!raf){t0=performance.now()-16;raf=requestAnimationFrame(tick)}}
    new IntersectionObserver(function(e){if(!e[e.length-1].isIntersecting||near)return;near=true;this.disconnect();
      for(var n=first;n<=last;n++){var m=pics[n]=new Image();m.alt='';m.src=DIR+'stop'+n+'.webp';m.style.opacity=0;cv.after(m)}
      up=-1;pos=Math.max(A,Math.min(B,where()));on=true;kick();if(!still)load(A,B)},{root:scroller===window?null:scroller,rootMargin:'90% 0px'}).observe(box);
    new IntersectionObserver(function(e){on=e[e.length-1].isIntersecting;box.classList.toggle('on',on);if(on)kick();else{cancelAnimationFrame(raf);raf=0}},{threshold:0}).observe(box);
    scroller.addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick)}
  function ease(k){k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)}

  /* house rules: the camera holds on a close-up while its rule is in the middle of the window, and moves between them */
  var li=[].slice.call(page.querySelectorAll('.rules li'));
  film(page.querySelector('.rules .film'),1,4,page.host,function(){var m=(innerHeight+72)/2,c=li.map(function(l){var r=l.getBoundingClientRect();return r.top+r.height/2});
    if(m<=c[0])return 0;for(var i=0;i<3;i++)if(m<c[i+1])return PER*(i+ease(((m-c[i])/(c[i+1]-c[i])-.22)/.56));return PER*3});
  /* footer: from the arm to the needle as it comes up */
  var f=foot.querySelector('.film');
  film(f,3,4,window,function(){var r=f.getBoundingClientRect();return PER*(2+ease((innerHeight-r.top-r.height*.3)/(r.height*.75)))});
})();
