/* SABR pages and the listening layer. Everything here reads what the app already keeps in this browser
   (finished records, places, ratings) and the baked track lengths in assets/demo.json. No Spotify calls. */
(function(){
  var hero=sabrShadows[0],foot=sabrShadows[1],pg=sabrShadows[2],box=pg.host,root=document.documentElement;
  var q=function(r,s){return r.querySelector(s)},qa=function(r,s){return [].slice.call(r.querySelectorAll(s))};
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches,DB={},back=null;
  function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function clean(t){return t.replace(/\s*[\(\[](feat|ft|with|prod)\.?\s[^\)\]]*[\)\]]/ig,'').replace(/\s+-\s+.*remaster.*$/i,'').trim()||t}
  function mmss(ms){var s=Math.round(ms/1000);return (s/60|0)+':'+('0'+s%60).slice(-2)}
  function len(a){return a.t.reduce(function(n,t){return n+t[2]},0)}
  /* same rule as the deck: the side changes at the track break nearest halfway */
  function flipAt(a){if(a.t.length<4)return a.t.length;var tot=len(a),p=0,b=1,bd=1/0;for(var k=1;k<a.t.length;k++){p+=a.t[k-1][2];var d=Math.abs(2*p-tot);if(d<bd){bd=d;b=k}}return b}
  function meta(id){var d=DB[id],m=albMeta(id);return d?{id:id,name:d.name,artist:d.artist,cover:d.cover,t:d.t}:m?{id:id,name:m.name,artist:m.artist,cover:m.cover}:null}
  function link(id){return location.origin+'/'+(DB[id]?'?record='+id:'')}

  /* ---- putting a record on, from anywhere ---- */
  async function play(id,al){
    if(!box.hidden)close(true);
    var C=null;for(var k in crates)if((crates[k].all||[]).some(function(x){return x.id===id&&!x.missing})){C=crates[k];break}
    var i=C?C.albs.findIndex(function(x){return x.id===id}):-1;
    if(i<0){var m=al||meta(id);if(!m)return toast("That record isn’t on the shelf.");if(typeof midRecord==='function'&&midRecord()&&album&&album.id!==id)return toast('Finish or lift the record that is on first.');
      if(mounted&&album&&album.id===id&&!finished){hideMini();docked=false;show('player');updateTrackUI();return updateNeedleBtn()}
      if(mounted)stopAll();openedFrom=null;return openAlbum(m)}
    railGo('crate-'+C.key);await new Promise(function(r){setTimeout(r,still?80:750)});
    active=C;select(C,i);await new Promise(function(r){setTimeout(r,still?80:650)});openFromShelf(C)}
  async function copy(id){var u=link(id);try{await navigator.clipboard.writeText(u);window.sabrDone&&sabrDone();toast('Link copied. It opens SABR with this record ready.')}catch(e){toast(u,8000)}}

  /* the album as the remote draws it: one line, a cut between tracks, the orange mark where you turn it over */
  function line(el,id,full){var d=DB[id];el.hidden=!d;if(!d)return;var T=len(d),F=flipAt(d),p=jget('ftb:pos:'+id,null),x=0,at=0,side=0,cuts='';
    d.t.forEach(function(t,i){if(i===F)side=x;else if(i)cuts+='<u style="left:'+(x/T*100).toFixed(2)+'%"></u>';if(p&&i===p.track)at=x+(p.pos||0)*1000;x+=t[2]});if(full)at=T;
    var f=side?(side/T*100).toFixed(2):0;
    el.innerHTML='<div class="bar" aria-hidden="true"><i style="width:'+(at/T*100).toFixed(2)+'%"></i>'+cuts+(f?'<b style="left:'+f+'%"></b>':'')+'</div><div class="tm"><span>'+(at?mmss(at):'0:00')+'</span>'+(f?'<span class="fl" style="left:'+f+'%">'+(at&&at<side?'Flip in '+mmss(side-at):at?'Side B':'Flip at '+mmss(side))+'</span>':'')+'<span>'+mmss(T)+'</span></div>'}
  /* light spilling off the cover, behind the record. Each bit takes its colour from the nearest edge of the sleeve and reaches as far as a slow noise lets it,
     so it hugs the square, breaks up, and falls differently for every album. Dark mode only, where light shows */
  function spill(img,seed){var N=200,P=.36,c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),G=palFrom(img,true).glowRGB,E=8,i,j;
    c.width=c.height=N;x.imageSmoothingQuality='high';x.drawImage(img,0,0,E*4,E*4);x.drawImage(c,0,0,E*4,E*4,0,40,E,E);var e=x.getImageData(0,40,E,E).data,o=x.createImageData(N,N),D=o.data;
    function r(a,b){var t=Math.sin(a*127.1+b*311.7+seed)*43758.5453;return t-Math.floor(t)}
    function mix(a,b,t){return a+(b-a)*t}
    function n(a,b){var u=Math.floor(a),w=Math.floor(b),f=a-u,g=b-w;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(r(u,w),r(u+1,w),f),mix(r(u,w+1),r(u+1,w+1),f),g)}
    function edge(u,v,k){u=u*(E-1);v=v*(E-1);var a=Math.min(E-2,Math.floor(u)),b=Math.min(E-2,Math.floor(v)),q=function(X,Y){return e[(Y*E+X)*4+k]/255};return mix(mix(q(a,b),q(a+1,b),u-a),mix(q(a,b+1),q(a+1,b+1),u-a),v-b)}
    for(j=0;j<N;j++)for(i=0;i<N;i++){var u=(i+.5)/N*(1+2*P)-P,v=(j+.5)/N*(1+2*P)-P,cu=Math.max(0,Math.min(1,u)),cv=Math.max(0,Math.min(1,v)),d=Math.hypot(u-cu,v-cv);if(d>=P)continue;
      var m=n(u*2.3+9,v*2.3+9)*.7+n(u*5.1+40,v*5.1+40)*.3;m=Math.max(0,Math.min(1,(m-.22)*1.8));
      var A=Math.exp(-Math.pow(d/(.035+.17*m),1.15))*(.25+.75*m)*Math.pow(1-d/P,1.5),C=[0,1,2].map(function(k){return edge(cu,cv,k)*.6+mix(mix(G[0][k],G[1%G.length][k],cu),mix(G[2%G.length][k],G[3%G.length][k],cu),cv)*.55}),t=.72/Math.max(.3,C[0],C[1],C[2]),p=(j*N+i)*4;
      D[p]=C[0]*t*255;D[p+1]=C[1]*t*255;D[p+2]=C[2]*t*255;D[p+3]=A*165+(r(i,j)-.5)*2}
    x.putImageData(o,0,0);return c.toDataURL()}
  function lit(el,src){if(!el||el.dataset.src===src)return;el.dataset.src=src||'';el.classList.remove('on');if(!src)return;var i=new Image();i.crossOrigin='anonymous';
    i.onload=function(){if(el.dataset.src!==src)return;try{for(var h=0,k=0;k<src.length;k++)h=(h*31+src.charCodeAt(k))%997;el.style.background='url('+spill(i,h)+') 0 0/100% 100%';el.classList.add('on')}catch(e){}};i.src=src}

  window.sabrPages={line:line,lit:lit,play:play,meta:meta,len:len,esc:esc,clean:clean,db:function(){return DB},ready:function(){return Object.keys(DB).length>0}};

  /* ---- the record for right now, at the top of the log ---- */
  function open_(){var pre=lsKey('ftb:pos:'),sp=spinsGet();return Object.keys(localStorage).filter(function(k){return k.indexOf(pre)===0&&localStorage.getItem(k)}).map(function(k){var id=k.slice(pre.length);return{id:id,at:(sp[id]||{}).last||0,where:ls.get('ftb:prog:'+id)}}).filter(function(o){return o.where&&meta(o.id)}).sort(function(a,b){return b.at-a.at})}
  function today(){var L=ALBUMS.map(function(s){return s.split('|')[2]}).filter(function(id){return DB[id]});return L[(Math.floor(Date.now()/864e5)*37)%L.length]}
  function sent(){try{var r=sessionStorage.getItem('sabr:rec');return r&&DB[r]?r:null}catch(e){return null}}
  function paintNow(){var n=q(pg,'.now'),s=sent(),id=s||today(),m=id&&meta(id);if(!m)return;var d=DB[id],h=new Date().getHours();
    q(n,'.k').textContent=s?picked()?'Your Pick':'Someone Sent You This':h>=17||h<5?'Tonight’s Record, the Same for Everyone':'Today’s Record, the Same for Everyone';
    q(n,'h2').textContent=clean(m.name);q(n,'.by').textContent=m.artist+(d?', '+d.t.length+' tracks, '+Math.round(len(d)/6e4)+' min':'');
    q(n,'img').src=m.cover||'';line(q(n,'.line'),id);lit(q(n,'.lit'),m.cover);var b=q(n,'.btn');b.innerHTML='Put it on<span>→</span>';b.onclick=function(){unsend();play(id)};n.hidden=false}
  /* picked from the list at /records, not sent by anyone */
  function picked(){return/\/records\/?$/.test(document.referrer)}
  function unsend(){try{sessionStorage.removeItem('sabr:rec')}catch(e){}}
  /* a shared link: one quiet prompt once the shelf is up. The hero and shelf stay as they are */
  var told=false;function tell(){var s=sent();if(!s||told||document.body.dataset.view!=='home'||document.body.classList.contains('splashing'))return;told=true;
    setTimeout(function(){toast((picked()?'':'Someone sent you ')+clean(DB[s].name)+' by '+DB[s].artist+(picked()?' is ready.':'.'),20000,{label:'Put it on',on:function(){unsend();play(s)}})},DEMO&&sessionStorage.getItem('ftb:demoNew')?7600:1600)}

  /* ---- an album as the record it is. A track is a band of grooves as wide as it is long, both sides cut to one scale,
     so the shorter side keeps more bare vinyl by the label. x runs 0 (rim) to 1 (last possible groove), t is ms into the side ---- */
  function cutSides(a,step,gap){var F=flipAt(a),S=[a.t.slice(0,F),a.t.slice(F)].filter(function(T){return T.length}),sum=function(T){return T.reduce(function(n,t){return n+t[2]},0)};
    var max=Math.max.apply(0,S.map(sum)),W=1-gap*(Math.max.apply(0,S.map(function(T){return T.length}))-1),n=0;
    return S.map(function(T){var x=0,t=0;return{ms:sum(T),bands:T.map(function(k){var w=k[2]/max*W,c=Math.max(1,Math.round(w/step)),g=[];for(var j=0;j<c;j++)g.push({x:x+(j+.5)*w/c,t:t+(j+.5)/c*k[2]});
      var b={i:n++,x:x,w:w,t:t,ms:k[2],g:g};x+=w+gap;t+=k[2];return b})}})}

  /* ---- one album, drawn to scale, playing through ---- */
  var Album=(function(){var sec=q(pg,'.album'),s=q(sec,'.s'),m=q(sec,'.m'),b=q(sec,'.clock button'),face=q(sec,'.face'),svg=q(face,'svg'),lab=q(face,'i'),arm=q(sec,'.arm line'),L=qa(sec,'.sides>div'),
      A,F,D,S,G=[],sum,pos,hold,done,on=false,go=false,id=0,last=0,mid,shown=-1,R0=470,R1=205;
    var spin=lab.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:1800,iterations:Infinity});spin.pause();
    function r(x){return R0-x*(R0-R1)}
    function cut(k){shown=k;G=[];svg.innerHTML='<circle class="v" cx="500" cy="500" r="499"/>'+S[k].bands.map(function(d){return '<g data-i="'+d.i+'">'+d.g.map(function(g){return '<circle cx="500" cy="500" r="'+r(g.x).toFixed(1)+'"/>'}).join('')+'</g>'}).join('');
      qa(svg,'g').forEach(function(g,i){qa(g,'circle').forEach(function(c,j){G.push({c:c,t:S[k].bands[i].g[j].t,i:i,on:0})})})}
    function turn(k){if(still)return cut(k);shown=k;
      face.animate([{transform:'rotateY(0)'},{transform:'rotateY(90deg)'}],{duration:420,easing:'cubic-bezier(.5,0,1,.6)',fill:'forwards'}).finished.then(function(a){cut(shown);draw();a.cancel();face.animate([{transform:'rotateY(-90deg)'},{transform:'none'}],{duration:520,easing:'cubic-bezier(.16,1,.3,1)'})}).catch(function(){})}
    function draw(){var k=pos<mid||F>=D.length||hold>0&&shown===0&&pos===mid?0:1;if(done)k=S.length-1;if(k!==shown)turn(k);
      var at=pos-(k?mid:0),B=S[k].bands,cur=B.findIndex(function(d){return at<d.t+d.ms}),x=cur<0?1:B[cur].x+B[cur].w*(at-B[cur].t)/B[cur].ms;
      if(G.length&&+svg.lastChild.dataset.i===B[B.length-1].i)G.forEach(function(g){var v=g.t>at?0:g.i===cur?2:1;if(v!==g.on){g.on=v;g.c.setAttribute('class',v===2?'c':v?'p':'')}});
      arm.setAttribute('x2',hold>0?1000:(500+(x>=1?R1-24:r(x))).toFixed(1));
      var t=pos;qa(sec,'.sides li').forEach(function(li,i){var p=Math.max(0,Math.min(1,t/D[i]));t-=D[i];li.className=p>=1?'p':p>0?'cur':'';li.style.setProperty('--p',(p*100).toFixed(1)+'%')});
      m.textContent=mmss(pos);s.textContent=done?(F<D.length?'Side B, Finished':'Finished'):hold>0?'Flip the record':k?'Side B':'Side A';go&&on&&!still?spin.play():spin.pause()}
    function tick(now){var dt=Math.min(50,now-last);last=now;if(hold>0){hold-=dt;if(hold<=0)hold=0}else{var n=pos+dt*sum/24000;if(pos<mid&&n>=mid&&mid<sum){n=mid;hold=700}pos=Math.min(sum,n);if(pos>=sum){done=true;go=false;b.textContent='Play again'}}draw();id=go&&on?requestAnimationFrame(tick):0}
    function run(){if(go&&on&&!id){last=performance.now();id=requestAnimationFrame(tick)}}
    function set(k){A=DB[k];if(!A)return;F=flipAt(A);D=A.t.map(function(t){return t[2]});sum=len(A);mid=D.slice(0,F).reduce(function(x,y){return x+y},0);S=cutSides(A,.0215,.034);
      var sc=Math.round(sum/1000);q(sec,'h2').textContent=(sc>=3600?(sc/3600|0)+' hr ':'')+((sc%3600)/60|0)+' min '+sc%60+' sec';
      q(sec,'.cap').textContent=A.name+' by '+A.artist+', drawn to scale. '+A.t.length+' tracks'+(F<A.t.length?' on two sides.':'.');
      L.forEach(function(d,j){var T=j?A.t.slice(F):A.t.slice(0,F);d.hidden=!T.length;q(d,'ol').innerHTML=T.map(function(t,i){return '<li data-i="'+(i+(j?F:0))+'"><span>'+'AB'[j]+(i+1)+'</span><b>'+esc(clean(t[0]))+'</b><span>'+mmss(t[2])+'</span></li>'}).join('')});
      q(sec,'.sides').classList.toggle('many',Math.max(F,A.t.length-F)>7);
      lab.style.backgroundImage='url("'+A.cover+'")';qa(sec,'.pick button').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.id===k)});
      hold=0;done=still;pos=still?sum:0;go=!still;cut(still?S.length-1:0);b.textContent=still?'Play again':'Pause';draw();run()}
    /* point at a track to find its band on the record */
    q(sec,'.sides').addEventListener('pointerover',function(e){var li=e.target.closest('li');qa(svg,'g').forEach(function(g){g.classList.toggle('hot',!!li&&g.dataset.i===li.dataset.i)})});
    q(sec,'.sides').addEventListener('pointerleave',function(){qa(svg,'g').forEach(function(g){g.classList.remove('hot')})});
    b.onclick=function(){if(done){done=false;pos=0;hold=0;go=true}else go=!go;b.textContent=go?'Pause':'Play';draw();run()};
    return{show:function(v){on=v;if(v&&!A){
        var want=['2PfGKHtqEX58bHtkQxJnWG','1bt6q2SruMsBtcerNVtpZB','4JAvwK4APPArjIsOdGoJXX','3mH6qwIy9crq0I9YQbOuDf',today()].filter(function(x,i,l){return DB[x]&&l.indexOf(x)===i});
        q(sec,'.pick').innerHTML=want.map(function(x){return '<button type="button" data-id="'+x+'" title="'+esc(DB[x].name)+'" aria-label="'+esc(DB[x].name+' by '+DB[x].artist)+'" style="background-image:url(&quot;'+esc(DB[x].cover)+'&quot;)"></button>'}).join('');
        q(sec,'.pick').onclick=function(e){var x=e.target.closest('button');if(x)set(x.dataset.id)};set(want[0])}else if(v)run();else spin.pause()}}})();

  /* ---- the log ---- */
  function mini(a,part){if(!a.t)return '<div class="mini"></div>';return '<div class="mini" aria-hidden="true">'+cutSides(a,.12,.07).map(function(S){return '<svg viewBox="0 0 100 100"><circle class="v" cx="50" cy="50" r="50"/>'+S.bands.map(function(d){return '<g class="'+(d.i>part?'':d.i===part?'c':'p')+'">'+d.g.map(function(g){return '<circle cx="50" cy="50" r="'+(46-g.x*28).toFixed(1)+'"/>'}).join('')+'</g>'}).join('')+'<circle class="l" cx="50" cy="50" r="12"/></svg>'}).join('')+'</div>'}
  function row(a,p1,p2,part,label){return '<div class="row"><img src="'+esc(a.cover||'')+'" alt="" loading="lazy"><div><h3>'+esc(clean(a.name))+'</h3><p>'+esc(a.artist)+'</p></div>'+mini(a,part)+'<div><p>'+esc(p1)+'</p><p>'+esc(p2)+'</p></div><div class="ac"><button type="button" class="btn line" data-play="'+a.id+'">'+label+'</button><button type="button" class="btn line" data-copy="'+a.id+'">Copy link</button>'+(a.t?'<button type="button" class="btn line" data-card="'+a.id+'">Save image</button>':'')+'</div></div>'}
  /* the profile, from the same numbers the app's own panel used. Previews earn nothing, so the demo has no level */
  var most=false,av=document.getElementById('rAv'),vt=document.getElementById('pfVaultT');
  function paintWho(){profPaint();var x=xpTotal(),L=lvlOf(x),w=q(pg,'.log .who'),b=q(pg,'.xp i'),a=q(w,'.av'),p=Math.round(L.into/L.need*100),name=document.getElementById('rName').textContent;
    w.hidden=!name;q(w,'.nm').textContent=name;q(w,'.lv').textContent=DEMO?'Previews Only':'Level '+L.l;a.style.backgroundImage=av.style.backgroundImage;a.textContent=av.textContent;
    b.hidden=DEMO;b.style.setProperty('--p',p+'%');b.setAttribute('aria-valuenow',p);
    q(pg,'.xp .x').textContent=DEMO?'No XP in the Demo':x.toLocaleString()+' XP';q(pg,'.xp .to').textContent=DEMO?'Full Plays Earn It, with Premium':(L.need-L.into).toLocaleString()+' XP to Level '+(L.l+1);
    q(pg,'.earn').hidden=DEMO;q(pg,'[data-a=cid]').hidden=DEMO||!ls.get('ftb:cid');q(pg,'[data-a=cid]').title=ls.get('ftb:cid')||'';q(pg,'[data-a=out]').textContent=DEMO?'Leave the demo':'Log out';vaultText()}
  function vaultText(){q(pg,'.vt').textContent=vt.textContent}
  new MutationObserver(vaultText).observe(vt,{childList:true,characterData:true,subtree:true});
  var A={backup:function(){document.getElementById('pfBackup').click()},restore:function(){document.getElementById('pfRestoreIn').click()},out:function(){logout()},
    cid:function(){navigator.clipboard.writeText(ls.get('ftb:cid')||'').then(function(){window.sabrDone&&sabrDone();toast('Client ID copied.')},function(){toast("Couldn't copy. Hover the button to see the ID.")})}};
  q(pg,'.acct').addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(b)A[b.dataset.a]()});
  /* your picture and your name open the log instead of a panel */
  window.profOpen=function(on){if(on)sabrGo('log')};
  ['aria-haspopup','aria-expanded','aria-controls'].forEach(function(k){document.getElementById('meBtn').removeAttribute(k)});
  function paintLog(){
    var ids=DEMO?prevIds():doneIds(),inf=DEMO?prevInfo:doneInfo,verb=DEMO?'Previewed':'Played';
    var R=ids.map(function(id){var d=inf(id)||{};return{a:meta(id),n:d.n||0,last:d.last||0,min:(d.min||0)+(DEMO?0:45*Math.max(0,(d.n||0)-(d.tn||0)))}}).filter(function(r){return r.a}).sort(function(x,y){return y.last-x.last});
    var O=open_(),plays=R.reduce(function(n,r){return n+r.n},0),min=R.reduce(function(n,r){return n+r.min},0),H='';
    paintWho();q(pg,'.log .sum').innerHTML=R.length?'<b>'+R.length+'</b> record'+(R.length>1?'s':'')+', <b>'+plays+'</b> '+(DEMO?'preview':'play')+(plays>1?'s':'')+' to the end, <b>'+(min<90?min+' min':Math.round(min/60)+' hr')+'</b>':'';
    if(O.length)H+='<h2>Still on the Platter</h2>'+O.slice(0,4).map(function(o){var a=meta(o.id),p=jget('ftb:pos:'+o.id,{});return row(a,o.where,o.at?'Left '+ago(o.at):'',p.track||0,'Pick it back up')}).join('');
    if(most)R.sort(function(x,y){return y.n-x.n||y.last-x.last});
    if(R.length)H+='<div class="hd"><h2>'+verb+' to the End</h2>'+(R.length>2?'<div class="sort" role="group" aria-label="Order"><button type="button" data-sort="0" aria-pressed="'+!most+'">Latest</button><button type="button" data-sort="1" aria-pressed="'+most+'">Most played</button></div>':'')+'</div>'+R.map(function(r){var v=jget('ftb:rev:'+r.a.id,{}),sc=revScore(v);return row(r.a,(r.n===1?'Once':r.n===2?'Twice':r.n+' times')+(sc?', '+scoreTxt(sc)+'/10':''),r.last?ago(r.last).replace(/^./,function(c){return c.toUpperCase()}):'',99,'Put it on')}).join('');
    if(!R.length)H+=(O.length?'<h2>Finished</h2>':'<h2>'+verb+' to the End</h2>')+'<p class="none">'+(DEMO?'Nothing yet. Play a record to the end in the demo and it’s listed here as a preview.':'Nothing yet. Play a record to the end and it lands here, and earns XP.')+'</p>'+(O.length?'':'<img class="arm" src="/__skin/setup/stop3.webp" alt="">');
    var cr=CRATES.map(function(c){var C=crates[c.key],L=C&&C.loaded?C.all.filter(function(x){return !x.missing}):[];return{t:c.title,n:L.filter(function(x){return (inf(x.id)||{}).n}).length,of:L.length}}).filter(function(c){return c.of});
    if(cr.length)H+='<h2>Crates</h2>'+cr.map(function(c){return '<div class="cr"><span>'+esc(c.t)+'</span><i style="--p:'+(c.n/c.of*100)+'%"></i><span>'+c.n+' of '+c.of+'</span></div>'}).join('');
    q(pg,'.log .body').innerHTML=H}
  q(pg,'.log').addEventListener('click',function(e){var b=e.target.closest('[data-play],[data-copy],[data-card],[data-sort]');if(!b)return;if(b.dataset.sort){most=b.dataset.sort==='1';paintLog();return q(pg,'[data-sort="'+(most?1:0)+'"]').focus()}if(b.dataset.card)return card(b.dataset.card);b.dataset.play?play(b.dataset.play):copy(b.dataset.copy)});

  /* ---- getting set up: a crate you flip through with the pointer. Three clicks fill the slots and go where the app keeps picks, so they are the first
     records in Your Crate after signing in. Someone already signed in can play with it; nothing of theirs is written ---- */
  var Three=(function(){
    var sec=q(pg,'.three'),bin=q(sec,'.bin'),cap=q(sec,'.cap'),h=q(sec,'h2'),sub=q(sec,'.say>p'),go=q(sec,'.say .btn'),slot=qa(sec,'.slots li'),IT=[],got=[],f=0,to=0,raf=0,last=0,W=1,S=1,seenIt=false,busy=0,shut=0;
    var mine=!DEMO&&!!jget('ftb:me'),fixed=false;
    function store(){if(mine||fixed)return;var P=got.map(function(a){return a.pick||[a.name,a.artist,a.id].join('|').replace(/[\r\n]/g,' ')}),sh=got.map(function(a){return a.al}).filter(Boolean);
      VAULT.put('ftb:picks',JSON.stringify(P));if(sh.length===got.length){VAULT.put('ftb:shelf:yours',JSON.stringify(sh));VAULT.put('ftb:picksSig',P.join('||'))}else VAULT.put('ftb:picksSig','')}
    function item(id){var d=DB[id];return{id:id,name:d.name,artist:d.artist,img:(d.cover||'').replace('ab67616d0000b273','ab67616d00001e02'),al:{id:id,name:d.name,artist:d.artist,year:(d.date||'').slice(0,4),date:d.date||'',cover:d.cover}}}
    function live(){return IT.filter(function(x){return !x.out})}
    function say(){var n=got.length,t=n>2?'Your Crate Is Ready':n===2?'One More':n?'Two More':'Pick Three You’d Never Skip';
      if(h.textContent!==t){h.textContent=t;if(!still)h.animate([{opacity:0,transform:'translateY(.18em)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'})}
      sub.textContent=n>2?(mine?'You’re signed in, so yours stays as it is.':'Connect Spotify to play it. Two minutes, once.'):'They start your own crate.';
      if(n>2&&go.hidden&&!still)go.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:480,easing:'cubic-bezier(.16,1,.3,1)'});go.hidden=n<3;
      if(mine){go.href='#crates';go.firstChild.textContent='Open the crates'}
      bin.classList.toggle('full',n>2);wake();slot.forEach(function(li,i){li.classList.toggle('next',i===n)})}
    function fill(i){var li=slot[i],a=got[i];li.innerHTML='';if(!a)return;var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Put '+a.name+' back');b.disabled=fixed;var im=new Image();im.alt='';im.src=a.img;b.append(im);b.onclick=function(){back_(i)};li.append(b)}
    function back_(i){if(busy)return;var a=got.splice(i,1)[0],x=IT.find(function(x){return x.id===a.id});if(x)x.out=false;store();slot.forEach(function(_,k){fill(k)});say();window.sabrCue&&sabrCue('close');wake();var n=x&&bin.contains(x.el)?x.el:null;if(n&&pg.activeElement===null)n.focus({preventScroll:true})}
    function take(x){if(!x||x.out||busy||got.length>2)return;var i=got.length,from=x.el.getBoundingClientRect(),end=slot[i].getBoundingClientRect(),kb=pg.activeElement===x.el;x.out=true;got.push(x);store();
      var L=live();to=Math.max(0,Math.min(L.length-1,to));wake();window.sabrCue&&sabrCue('open');if(kb&&got.length<3&&L[Math.round(to)])L[Math.round(to)].el.focus({preventScroll:true});
      function land(){fill(i);say();window.sabrCue&&sabrCue(i===2?'done':'clack');if(kb&&i===2)go.focus({preventScroll:true})}
      if(still)return land();
      busy++;var im=new Image();im.src=x.img;im.className='fly';im.alt='';im.style.width=im.style.height=end.width+'px';pg.append(im);var k=from.width/end.width,mx=(from.left+end.left)/2,my=Math.min(from.top,end.top)-30;
      im.animate([{transform:'translate('+from.left+'px,'+from.top+'px) scale('+k+')'},{transform:'translate('+(from.left+(end.left-from.left)*.18)+'px,'+(from.top-46)+'px) scale('+k*1.02+') rotate(-2deg)',offset:.26,easing:'cubic-bezier(.5,0,.2,1)'},{transform:'translate('+end.left+'px,'+end.top+'px) scale(1)'}],{duration:640,easing:'cubic-bezier(.2,.7,.3,1)',fill:'forwards'}).finished.then(function(){busy--;land();im.remove();
        slot[i].animate([{transform:'none'},{transform:'translateY(3px)',offset:.35},{transform:'none'}],{duration:180,easing:'ease-out'})})}
    function wake(){if(!raf&&IT.length){last=performance.now();raf=requestAnimationFrame(step)}}
    function step(t){raf=0;var d=Math.min(.05,(t-last)/1000),L=live(),m=still?1:1-Math.exp(-d*11),mv=0;last=t;f+=(to-f)*m;mv=Math.abs(to-f);var g2=got.length>2?1:0;shut+=(g2-shut)*m*.7;mv=Math.max(mv,Math.abs(g2-shut));
      L.forEach(function(x,i){if(x.p==null)x.p=i;x.p+=(i-x.p)*m;mv=Math.max(mv,Math.abs(i-x.p))});draw(L);if(mv>.002)raf=requestAnimationFrame(step)}
    function draw(L){var n=L.length,g=(W-S*1.9)/Math.max(1,n-1);IT.forEach(function(x){x.el.style.visibility=x.out?'hidden':'';if(x.out)x.el.tabIndex=-1});
      L.forEach(function(x){var e=x.p-f,c=Math.max(-1,Math.min(1,e)),A=Math.abs(c);c+=((x.p<(n-1)/2?-1:1)-c)*shut;A=Math.abs(c);
        var X=S*.95+x.p*g+c*S*.42*(1-shut*.7);x.el.style.transform='translate3d('+X.toFixed(1)+'px,0,'+(-S*.32*A).toFixed(1)+'px) rotateY('+(-c*62).toFixed(2)+'deg)';x.el.style.zIndex=200-Math.round(Math.abs(shut>.4?x.p-(n-1)/2:e)*4);x.el.style.setProperty('--dim',(A*.34+Math.min(.36,Math.abs(e)*.022)+shut*.25).toFixed(3))});
      var o=L[Math.max(0,Math.min(n-1,Math.round(f)))];if(o){if(cap._o!==o||o.el.tabIndex){cap._o=o;q(cap,'b').textContent=o.name;q(cap,'span').textContent=o.artist;L.forEach(function(x){x.el.tabIndex=x===o?0:-1})}
        var w=cap.offsetWidth,m0=bin.offsetLeft;cap.style.translate=Math.max(0,Math.min(W+2*m0-w,S*.95+f*g+m0-w/2)).toFixed(1)+'px 0'}}
    function size(){W=bin.clientWidth;S=(q(bin,'button')||bin).offsetWidth||1;if(W)draw(live())}
    function build(){if(IT.length)return;var A=ALBUMS.map(function(s){return s.split('|')[2]}).filter(function(id){return DB[id]&&DB[id].cover}),N=Math.min(24,A.length),P=mine?[]:picks();if(!N)return;
      /* spread over the whole crate, a different handful each visit */
      var st=Math.floor(Math.random()*A.length),ids=[];for(var i=0;i<N;i++){var id=A[(st+Math.floor(i*A.length/N))%A.length];if(ids.indexOf(id)<0)ids.push(id)}
      fixed=P.length>3;P.slice(0,3).forEach(function(s){var z=s.split('|');if(z[2]&&DB[z[2]]){var a=item(z[2]);a.pick=s;got.push(a)}else got.push({id:z[2]||s,name:z[0],artist:z[1]||'',pick:s,img:((jget('ftb:shelf:yours',[])||[]).find(function(y){return y&&y.id===z[2]})||{}).cover||''})});
      IT=ids.filter(function(id){return !got.some(function(a){return a.id===id})}).map(item);
      IT.forEach(function(x){var b=x.el=document.createElement('button');b.type='button';b.tabIndex=-1;b.setAttribute('aria-label','Pick '+x.name+' by '+x.artist);var im=new Image();im.alt='';im.draggable=false;im.src=x.img;b.append(im);
        b.onclick=function(e){if(!e.detail)take(x)};b.onfocus=function(){to=live().indexOf(x);wake()};bin.append(b)});
      slot.forEach(function(_,i){fill(i)});say();new ResizeObserver(size).observe(bin);size();
      if(!still){f=0;to=Math.floor(IT.length*.42);wake()}else{f=to=Math.floor(IT.length*.42);size()}}
    function at(e){var r=bin.getBoundingClientRect(),n=live().length;return Math.max(0,Math.min(n-1,(e.clientX-r.left-S*.95)/((W-S*1.9)/Math.max(1,n-1))))}
    bin.addEventListener('pointermove',function(e){if(got.length>2)return;to=at(e);wake()});
    bin.addEventListener('pointerleave',function(){to=Math.round(to);wake()});
    bin.addEventListener('click',function(e){if(e.detail)take(live()[Math.round(f)])});
    function ready(){if(seenIt&&Object.keys(DB).length)build()}
    new IntersectionObserver(function(e){if(e[e.length-1].isIntersecting){seenIt=true;ready()}},{rootMargin:'0px 0px -15% 0px'}).observe(sec);
    return{ready:ready,key:function(e){if(!IT.length||!bin.contains(pg.activeElement))return;var k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!k)return;e.preventDefault();var L=live(),i=Math.max(0,Math.min(L.length-1,Math.round(to)+k));L[i].el.focus({preventScroll:true})},got:function(){return got}}})();
  window.sabrThree=Three;

  /* the header's key sits on the page you are on. Opening a page slides it there from Crates */
  var Tabs=(function(){var T=sabrShadows.map(function(s){return q(s,'.nav .keys')}).filter(Boolean);
    function put(t,jump){var a=q(t,'[aria-current]')||t.querySelector('a'),k=t.key;qa(t,'a').forEach(function(x){x.classList.toggle('on',x===a)});if(!a.offsetWidth)return;
      if(jump)k.style.transition='none';k.style.translate=a.offsetLeft+'px 0';k.style.width=a.offsetWidth+'px';if(jump){k.offsetWidth;k.style.transition=''}}
    T.forEach(function(t){t.key=document.createElement('i');t.key.className='key';t.prepend(t.key);new ResizeObserver(function(){if(!t.w)put(t,true)}).observe(t);put(t,true)});
    return function(p,fresh){var t=q(pg,'.nav .keys'),L=qa(t,'a');
      function mark(){L.forEach(function(a){a.getAttribute('href')==='#'+p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')})}
      clearTimeout(t.w);t.w=0;if(!fresh||still){mark();return put(t,still)}
      L.forEach(function(a){a.removeAttribute('aria-current')});put(t,true);mark();t.w=setTimeout(function(){t.w=0;put(t)},380)}})();

  /* ---- routes: #how, #how-rules, #how-setup, #log. Back button and Esc close ---- */
  /* one page, three parts. The album plays only while it is on screen */
  var calm=function(){return still?'auto':'smooth'};
  new IntersectionObserver(function(e){if(!box.hidden)Album.show(e[e.length-1].isIntersecting)},{threshold:.15}).observe(q(pg,'.album'));
  function part(t,jump){Album.show(true);if(t!=='album')Album.show(false);var s=pg.getElementById('p-'+t);
    if(t==='album')return box.scrollTo({top:0,behavior:jump?'auto':calm()});
    s.scrollIntoView({block:'start',behavior:jump?'auto':calm()});s.style.outline='none';s.focus({preventScroll:true})}
  var behind=['home','rail','rMe','railShow'].map(function(i){return document.getElementById(i)}).filter(Boolean);
  function open(r){var p=r.split('-'),shut=box.hidden,fresh=box.hidden||q(pg,'[data-p='+p[0]+']').hidden;if(box.hidden){back=document.activeElement;box.hidden=false;behind.forEach(function(x){x.inert=true});root.style.overflow='hidden';
      if(!still)box.animate([{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0)'}],{duration:550,easing:'cubic-bezier(.76,0,.24,1)'})}
    if(fresh||p[0]!=='how')box.scrollTop=0;qa(pg,'main').forEach(function(m){m.hidden=m.dataset.p!==p[0]});box.setAttribute('aria-label',p[0]==='log'?'Your Log':p[0]==='you'?'For You':'How It Plays');
    Tabs(p[0],shut);
    var h=q(pg,'main:not([hidden]) h1');h.tabIndex=-1;h.style.outline='none';h.focus({preventScroll:true});
    if(p[0]==='how')part(p[1]||'album',fresh);else{Album.show(false);if(p[0]==='you')window.sabrYou&&sabrYou();else{paintNow();paintLog()}}}
  function close(quiet){if(box.hidden)return;Album.show(false);box.hidden=true;behind.forEach(function(x){x.inert=false});root.style.overflow='';
    if(/^#(how|log|you)/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);if(!quiet&&back&&back.focus)back.focus({preventScroll:true})}
  window.sabrGo=function(to){
    if(/^(how(-rules|-setup)?|log|you)$/.test(to)){if(location.hash!=='#'+to)history[box.hidden?'pushState':'replaceState']({sabr:to},'','#'+to);return open(to)}
    close(true);
    if(to==='connect'){sessionStorage.setItem('ftb:toApp','1');return logout()}
    if(to==='crates')return railGo('crate-mine');
    if(to.indexOf('crate-')===0)return railGo(to);
    scrollTo({top:0,behavior:still?'auto':'smooth'})};
  addEventListener('popstate',function(){var r=location.hash.slice(1);/^(how|log|you)/.test(r)?open(r):close()});
  /* while a page is open the shelf's own keys stay quiet */
  addEventListener('keydown',function(e){if(box.hidden)return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();return close()}
    Three.key(e);e.stopImmediatePropagation()},true);

  /* ---- sharing a record: a link, or a card with the album drawn to scale ---- */
  async function card(id){var a=meta(id);if(!a||!a.t)return;var T=a.t,tot=len(a),F=flipAt(a),done=!DEMO&&(doneInfo(id)||{}).n,pre=DEMO&&(prevInfo(id)||{}).n;var TF='"Hanken Grotesk","Tiro Devanagari Hindi","Tiro Gurmukhi",Arial',ind=/[\u0900-\u0a7f]/.test(a.name)?'400 ':'600 ';await Promise.all(['600 60px "Hanken Grotesk"','60px "Tiro Devanagari Hindi"','60px "Tiro Gurmukhi"'].map(function(f){return document.fonts.load(f,a.name+(a.artist||''))})).catch(function(){});var shot=new Image();shot.src='/__skin/setup/stop4.webp';await shot.decode().catch(function(){shot=null});
    var c=document.createElement('canvas');c.width=1200;c.height=630;var x=c.getContext('2d'),W=1104;x.fillStyle='#0a0a0a';x.fillRect(0,0,1200,630);x.fillStyle='#f5f5f3';x.textBaseline='alphabetic';
    x.save();x.translate(964,48);x.scale(.14,.14);sabrWord.forEach(function(d){x.fill(new Path2D(d),'evenodd')});x.restore();
    x.font='500 26px '+TF;x.fillText(done?'Played to the End':pre?'Previewed to the End':'On the Platter',48,78);
    var n=clean(a.name),fs=104;do{x.font=ind+fs+'px '+TF;fs-=4}while(x.measureText(n).width>W&&fs>40);x.fillText(n,44,236);
    x.fillStyle='#a3a29e';x.font='500 30px '+TF;x.fillText((a.artist||'')+', '+T.length+' tracks, '+mmss(tot),48,290);
    /* the needle, in the corner */
    if(shot)x.drawImage(shot,130,560,1430,817,640,310,560,320);
    /* both sides of the record, cut to scale, standing on the bottom margin */
    cutSides(a,.045,.045).forEach(function(S,k){var cx=48+130+k*284,cy=452;x.fillStyle='#1c1c1b';x.beginPath();x.arc(cx,cy,130,0,7);x.fill();x.lineWidth=1.6;x.strokeStyle='#f5f5f3';
      S.bands.forEach(function(d){d.g.forEach(function(g){x.beginPath();x.arc(cx,cy,122-g.x*70,0,7);x.stroke()})});x.fillStyle='#ff4a1c';x.beginPath();x.arc(cx,cy,40,0,7);x.fill();x.fillStyle='#0a0a0a';x.beginPath();x.arc(cx,cy,5,0,7);x.fill()});
    c.toBlob(function(bl){var l=document.createElement('a');l.href=URL.createObjectURL(bl);l.download='sabr-'+n.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png';l.click();setTimeout(function(){URL.revokeObjectURL(l.href)},4000);window.sabrDone&&sabrDone();toast('Image saved to your downloads.')});return c}
  window.sabrCard=card;

  /* ---- first screen for a new visitor: hear it before setting anything up ---- */
  function gate(){var st=q(document,'#gate .gStep[data-step="1"]');if(!st||q(st,'.gTry'))return;var b=document.createElement('button');b.type='button';b.className='gTry';b.textContent='Hear the demo first';b.onclick=function(){document.getElementById('gDemo').click()};q(st,'.gAct').append(b);
    var s=sent();if(s){var p=document.createElement('p');p.className='gSent';p.textContent=(picked()?'You picked ':'Someone sent you ')+clean(DB[s].name)+' by '+DB[s].artist+'. It’s in the crates, and in the demo.';q(st,'.gLead').after(p)}}

  /* written only when it changes: this runs on every body class change, and a rewrite would drop keyboard focus from the links */
  var footWas='';function paintFoot(){var h=CRATES.map(function(c){var C=crates[c.key],n=C&&C.loaded?C.all.filter(function(x){return !x.missing}).length:0;return '<li><a href="#crate-'+c.key+'">'+esc(c.title)+'</a>'+(n?' <span>'+n+'</span>':'')+'</li>'}).join('');if(h!==footWas)q(foot,'.fc').innerHTML=footWas=h}
  if(!DEMO)sabrShadows.forEach(function(s){qa(s,'.conn').forEach(function(a){a.remove()})});
  demoLoad().catch(function(){return{}}).then(function(d){DB=d||{};Three.ready();gate();paintFoot();tell();setTimeout(paintFoot,4000);
    new MutationObserver(function(){if(document.body.dataset.view==='home'){paintFoot();tell()}}).observe(document.body,{attributes:true,attributeFilter:['data-view','class']});
    var r=location.hash.slice(1);if(/^(how(-rules|-setup)?|log|you)$/.test(r)&&document.body.dataset.view==='home')open(r)});

  /* ---- the player's tracklist: the sleeve on top, tracks numbered by side (A1, B1), each line as long as its track ---- */
  (function(){var ul=document.getElementById('tracklist'),sb=document.getElementById('sleeveback'),slv=document.createElement('div');slv.className='slv';slv.setAttribute('aria-hidden','true');slv.innerHTML='<i></i><img alt="">';sb.insertBefore(slv,document.getElementById('kicker'));
    var note=document.createElement('span');sb.querySelector('.foot').append(note);
    function sec(t){return t.split(':').reduce(function(n,x){return n*60+(+x||0)},0)}
    function dress(){if(!ul.children.length)return;var c=album&&album.cover;slv.hidden=!c;if(c)slv.lastChild.src=c;
      var side='',k=0,max=1,rows=[];[].forEach.call(ul.children,function(li){if(li.dataset.i==null){side=side?'B':'A';k=0;return}k++;if(side)q(li,'.n').textContent=side+k;var n=sec(q(li,'.d').textContent);max=Math.max(max,n);rows.push([li,n])});
      rows.forEach(function(r){r[0].style.setProperty('--l',(r[1]/max).toFixed(3))});
      /* the demo's long note moves to the foot, beside the time left */
      var m=q(sb,'.artist .meta'),t=m&&m.firstChild,x=t?t.nodeValue.split('. The demo'):[];note.textContent='';if(x[1]){t.nodeValue=x[0];note.textContent='Demo: up to '+(x[1].match(/\d+/)||[30])[0]+' seconds of each'}}
    new MutationObserver(dress).observe(ul,{childList:true});dress()})();
})();
