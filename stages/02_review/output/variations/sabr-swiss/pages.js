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
    if(i<0){var m=al||meta(id);if(!m)return toast("That record isn't on the shelf.");if(typeof midRecord==='function'&&midRecord()&&album&&album.id!==id)return toast('Finish or lift the record that is on first.');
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
    q(n,'.k').textContent=s?'Someone sent you this':h>=17||h<5?'Tonight’s record, the same for everyone':'Today’s record, the same for everyone';
    q(n,'h2').textContent=clean(m.name);q(n,'.by').textContent=m.artist+(d?', '+d.t.length+' tracks, '+Math.round(len(d)/6e4)+' min':'');
    q(n,'img').src=m.cover||'';line(q(n,'.line'),id);lit(q(n,'.lit'),m.cover);var b=q(n,'.btn');b.innerHTML='Put it on<span>→</span>';b.onclick=function(){unsend();play(id)};n.hidden=false}
  function unsend(){try{sessionStorage.removeItem('sabr:rec')}catch(e){}}
  /* a shared link: one quiet prompt once the shelf is up. The hero and shelf stay as they are */
  var told=false;function tell(){var s=sent();if(!s||told||document.body.dataset.view!=='home'||document.body.classList.contains('splashing'))return;told=true;
    setTimeout(function(){toast('Someone sent you '+clean(DB[s].name)+' by '+DB[s].artist+'.',20000,{label:'Put it on',on:function(){unsend();play(s)}})},DEMO&&sessionStorage.getItem('ftb:demoNew')?7600:1600)}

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
      m.textContent=mmss(pos);s.textContent=done?(F<D.length?'Side B, finished':'Finished'):hold>0?'Flip the record':k?'Side B':'Side A';go&&on&&!still?spin.play():spin.pause()}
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
    w.hidden=!name;q(w,'.nm').textContent=name;q(w,'.lv').textContent=DEMO?'Previews only':'Level '+L.l;a.style.backgroundImage=av.style.backgroundImage;a.textContent=av.textContent;
    b.hidden=DEMO;b.style.setProperty('--p',p+'%');b.setAttribute('aria-valuenow',p);
    q(pg,'.xp .x').textContent=DEMO?'No XP in the demo':x.toLocaleString()+' XP';q(pg,'.xp .to').textContent=DEMO?'Full plays earn it, with Premium':(L.need-L.into).toLocaleString()+' XP to level '+(L.l+1);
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
    paintWho();q(pg,'.log .sum').innerHTML=R.length?'<b>'+R.length+'</b> record'+(R.length>1?'s':'')+', <b>'+plays+'</b> '+(DEMO?'preview':'play')+(plays>1?'s':'')+' front to back, <b>'+(min<90?min+' min':Math.round(min/60)+' hr')+'</b>':'';
    if(O.length)H+='<h2>Still on the platter</h2>'+O.slice(0,4).map(function(o){var a=meta(o.id),p=jget('ftb:pos:'+o.id,{});return row(a,o.where,o.at?'Left '+ago(o.at):'',p.track||0,'Pick it back up')}).join('');
    if(most)R.sort(function(x,y){return y.n-x.n||y.last-x.last});
    if(R.length)H+='<div class="hd"><h2>'+verb+' front to back</h2>'+(R.length>2?'<div class="sort" role="group" aria-label="Order"><button type="button" data-sort="0" aria-pressed="'+!most+'">Latest</button><button type="button" data-sort="1" aria-pressed="'+most+'">Most played</button></div>':'')+'</div>'+R.map(function(r){var v=jget('ftb:rev:'+r.a.id,{}),sc=revScore(v);return row(r.a,(r.n===1?'Once':r.n===2?'Twice':r.n+' times')+(sc?', '+scoreTxt(sc)+'/10':''),r.last?ago(r.last).replace(/^./,function(c){return c.toUpperCase()}):'',99,'Put it on')}).join('');
    if(!R.length)H+=(O.length?'<h2>Finished</h2>':'<h2>'+verb+' front to back</h2>')+'<p class="none">'+(DEMO?'Nothing yet. Play a record to the end in the demo and it’s listed here as a preview.':'Nothing yet. Play a record to the end and it lands here, and earns XP.')+'</p>'+(O.length?'':'<img class="arm" src="/__skin/setup/stop3.webp" alt="">');
    var cr=CRATES.map(function(c){var C=crates[c.key],L=C&&C.loaded?C.all.filter(function(x){return !x.missing}):[];return{t:c.title,n:L.filter(function(x){return (inf(x.id)||{}).n}).length,of:L.length}}).filter(function(c){return c.of});
    if(cr.length)H+='<h2>Crates</h2>'+cr.map(function(c){return '<div class="cr"><span>'+esc(c.t)+'</span><i style="--p:'+(c.n/c.of*100)+'%"></i><span>'+c.n+' of '+c.of+'</span></div>'}).join('');
    q(pg,'.log .body').innerHTML=H}
  q(pg,'.log').addEventListener('click',function(e){var b=e.target.closest('[data-play],[data-copy],[data-card],[data-sort]');if(!b)return;if(b.dataset.sort){most=b.dataset.sort==='1';paintLog();return q(pg,'[data-sort="'+(most?1:0)+'"]').focus()}if(b.dataset.card)return card(b.dataset.card);b.dataset.play?play(b.dataset.play):copy(b.dataset.copy)});

  /* ---- routes: #how, #how-rules, #how-setup, #log. Back button and Esc close ---- */
  /* one page, three parts. The album plays only while it is on screen */
  var calm=function(){return still?'auto':'smooth'};
  new IntersectionObserver(function(e){if(!box.hidden)Album.show(e[e.length-1].isIntersecting)},{threshold:.15}).observe(q(pg,'.album'));
  function part(t,jump){Album.show(true);if(t!=='album')Album.show(false);var s=pg.getElementById('p-'+t);
    if(t==='album')return box.scrollTo({top:0,behavior:jump?'auto':calm()});
    s.scrollIntoView({block:'start',behavior:jump?'auto':calm()});s.style.outline='none';s.focus({preventScroll:true})}
  var behind=['home','rail','rMe','railShow'].map(function(i){return document.getElementById(i)}).filter(Boolean);
  function open(r){var p=r.split('-'),fresh=box.hidden||q(pg,'[data-p='+p[0]+']').hidden;if(box.hidden){back=document.activeElement;box.hidden=false;behind.forEach(function(x){x.inert=true});root.style.overflow='hidden';
      if(!still)box.animate([{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0)'}],{duration:550,easing:'cubic-bezier(.76,0,.24,1)'})}
    if(fresh||p[0]!=='how')box.scrollTop=0;qa(pg,'main').forEach(function(m){m.hidden=m.dataset.p!==p[0]});box.setAttribute('aria-label',p[0]==='log'?'Your log':p[0]==='you'?'For you':'How it plays');
    qa(pg,'.nav a').forEach(function(a){a.getAttribute('href')==='#'+p[0]?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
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
    e.stopImmediatePropagation()},true);

  /* ---- sharing a record: a link, or a card with the album drawn to scale ---- */
  async function card(id){var a=meta(id);if(!a||!a.t)return;var T=a.t,tot=len(a),F=flipAt(a),done=!DEMO&&(doneInfo(id)||{}).n,pre=DEMO&&(prevInfo(id)||{}).n;await document.fonts.load('600 60px "Bricolage Grotesque"').catch(function(){});var shot=new Image();shot.src='/__skin/setup/stop4.webp';await shot.decode().catch(function(){shot=null});
    var c=document.createElement('canvas');c.width=1200;c.height=630;var x=c.getContext('2d'),W=1104;x.fillStyle='#0a0a0a';x.fillRect(0,0,1200,630);x.fillStyle='#f5f5f3';x.textBaseline='alphabetic';
    x.save();x.translate(986,48);x.scale(.4,.4);'sabr'.split('').forEach(function(k){x.fill(new Path2D(sabrPaths[k]),'evenodd');x.translate(105,0)});x.restore();
    x.font='500 26px "Bricolage Grotesque",Arial';x.fillText(done?'Played front to back':pre?'Previewed front to back':'On the platter',48,78);
    var n=clean(a.name),fs=104;do{x.font='600 '+fs+'px "Bricolage Grotesque",Arial';fs-=4}while(x.measureText(n).width>W&&fs>40);x.fillText(n,44,236);
    x.fillStyle='#a3a29e';x.font='500 30px "Bricolage Grotesque",Arial';x.fillText((a.artist||'')+', '+T.length+' tracks, '+mmss(tot),48,290);
    /* the needle, in the corner */
    if(shot)x.drawImage(shot,130,560,1430,817,640,310,560,320);
    /* both sides of the record, cut to scale, standing on the bottom margin */
    cutSides(a,.045,.045).forEach(function(S,k){var cx=48+130+k*284,cy=452;x.fillStyle='#1c1c1b';x.beginPath();x.arc(cx,cy,130,0,7);x.fill();x.lineWidth=1.6;x.strokeStyle='#f5f5f3';
      S.bands.forEach(function(d){d.g.forEach(function(g){x.beginPath();x.arc(cx,cy,122-g.x*70,0,7);x.stroke()})});x.fillStyle='#ff4a1c';x.beginPath();x.arc(cx,cy,40,0,7);x.fill();x.fillStyle='#0a0a0a';x.beginPath();x.arc(cx,cy,5,0,7);x.fill()});
    c.toBlob(function(bl){var l=document.createElement('a');l.href=URL.createObjectURL(bl);l.download='sabr-'+n.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png';l.click();setTimeout(function(){URL.revokeObjectURL(l.href)},4000);window.sabrDone&&sabrDone();toast('Image saved to your downloads.')});return c}
  window.sabrCard=card;

  /* ---- first screen for a new visitor: hear it before setting anything up ---- */
  function gate(){var st=q(document,'#gate .gStep[data-step="1"]');if(!st||q(st,'.gTry'))return;var b=document.createElement('button');b.type='button';b.className='gTry';b.textContent='Hear the demo first';b.onclick=function(){document.getElementById('gDemo').click()};q(st,'.gAct').append(b);
    var s=sent();if(s){var p=document.createElement('p');p.className='gSent';p.textContent='Someone sent you '+clean(DB[s].name)+' by '+DB[s].artist+'. It’s in the crates, and in the demo.';q(st,'.gLead').after(p)}}

  /* written only when it changes: this runs on every body class change, and a rewrite would drop keyboard focus from the links */
  var footWas='';function paintFoot(){var h=CRATES.map(function(c){var C=crates[c.key],n=C&&C.loaded?C.all.filter(function(x){return !x.missing}).length:0;return '<li><a href="#crate-'+c.key+'">'+esc(c.title)+'</a>'+(n?' <span>'+n+'</span>':'')+'</li>'}).join('');if(h!==footWas)q(foot,'.fc').innerHTML=footWas=h}
  if(!DEMO)sabrShadows.forEach(function(s){qa(s,'.conn').forEach(function(a){a.remove()})});
  demoLoad().catch(function(){return{}}).then(function(d){DB=d||{};gate();paintFoot();tell();setTimeout(paintFoot,4000);
    new MutationObserver(function(){if(document.body.dataset.view==='home'){paintFoot();tell()}}).observe(document.body,{attributes:true,attributeFilter:['data-view','class']});
    var r=location.hash.slice(1);if(/^(how(-rules|-setup)?|log|you)$/.test(r)&&document.body.dataset.view==='home')open(r)});
})();
