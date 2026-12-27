/* For you: a record picked from what this person already likes, their own Spotify albums if they ask for them, and any album at all.
   Anything put on from here is on trial: when it ends, or back on this page, they keep it in their crate or leave it out.
   Spotify is asked only when they press a button: two or three requests, then the list stays in this browser */
(function(){
  var P=window.sabrPages,pg=sabrShadows[2],box=pg.querySelector('.you'),q=function(s){return box.querySelector(s)},esc=P.esc,EXTRA='user-library-read user-top-read';
  function read(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}
  function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  var who=function(){return (jget('ftb:me')||{}).id||''},TK=DEMO?'sabr:demo:tried':'sabr:tried';
  function own(){if(DEMO)return null;var o=read('sabr:own',null);return o&&o.me===who()?o:null}
  /* the crate that is theirs to change: Your Crate, or Arnav's for the owner */
  function mine(){return crates.yours||(isOwner()?crates.mine:null)}
  function has(id){var C=mine();return !!C&&(C.all||[]).some(function(x){return x.id===id})}
  function find(id){var o=own();return P.meta(id)||(o&&o.al.find(function(a){return a.id===id}))||(read(TK,{})[id]||{}).a||null}
  function slim(a){var d=P.db()[a.id]||{};return{id:a.id,name:a.name,artist:a.artist,cover:a.cover,date:a.date||d.date||'',year:a.year||(a.date||d.date||'').slice(0,4)}}

  /* ---- on trial ---- */
  function tried(id,v,extra){var T=read(TK,{}),a=find(id)||(album&&album.id===id?album:null);if(!a)return;T[id]=Object.assign(T[id]||{a:slim(a)},{at:Date.now(),v:v},extra||{});
    var K=Object.keys(T).filter(function(k){return !T[k].v}).sort(function(x,y){return T[y].at-T[x].at});K.slice(12).forEach(function(k){delete T[k]});write(TK,T)}
  function keep(id){var C=mine(),a=find(id);if(!C||!a)return toast('Your crate hasn’t loaded yet. Try again in a moment.');if(!has(id))addAlbum(C,slim(a));tried(id,'keep');paint()}
  function pass(id){var a=find(id);tried(id,'pass');paint();toast('Left out. '+P.clean(a.name)+' won’t come up in Surprise me.',6000,{label:'Undo',on:function(){tried(id,'');paint()}})}
  function put(a){if(!has(a.id))tried(a.id,'');if(now&&now.a.id===a.id)now=null;P.play(a.id,slim(a))}

  /* the question on the finished card. The card's own code is untouched: this runs after it */
  var card=window.showFinale,ask=document.createElement('div');ask.className='sabrKeep';ask.hidden=true;
  document.querySelector('#finale .row').before(ask);
  window.showFinale=function(d,X,C){card(d,X,C);var id=album.id,name=mine()&&mine().key==='mine'?'Arnav’s Crate':'your crate',T=read(TK,{})[id];
    ask.hidden=!mine()||has(id)||!!(T&&T.v==='pass');if(ask.hidden)return;tried(id,'',{done:1});
    ask.innerHTML='<p>Keep it in '+name+'?</p><div><button type="button" class="btn">Keep it</button><button type="button" class="btn">Not this one</button></div>';
    var b=ask.querySelectorAll('button'),end=function(t){ask.innerHTML='<p role="status">'+t+'</p>';document.getElementById('closeFinale').focus({preventScroll:true})};
    b[0].onclick=function(){keep(id);end('It’s in '+name)};b[1].onclick=function(){tried(id,'pass');end('Left out. It won’t come up in Surprise me')};b[0].focus({preventScroll:true})};

  /* ---- surprise me ---- */
  var now=null,seen=[],limit=0;
  function month(t){var d=new Date(t);return isNaN(d)?'':d.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}
  function mins(a){var d=P.db()[a.id],ms=a.ms||(d?P.len(d):0);return ms?Math.round(ms/6e4):0}
  function pool(){var G={top:[],saved:[],crate:[],artist:[],rest:[]},T=read(TK,{}),o=own(),took={},D=P.db(),played=function(id){return ((DEMO?prevInfo:doneInfo)(id)||{}).n};
    function add(g,a,why){var k=norm(a.name)+norm(a.artist);if(!a.id||took[k]||T[a.id]&&T[a.id].v!=='keep'||mounted&&album&&album.id===a.id&&!finished)return;if(limit&&!(mins(a)&&mins(a)<=limit))return;took[k]=1;G[g].push({a:a,why:why})}
    if(o)o.al.forEach(function(a){a.top?add('top',a,'On repeat for you lately'):add('saved',a,month(a.added)?'You saved this in '+month(a.added):'From your saved albums')});
    var C=mine();if(C)(C.all||[]).forEach(function(a){if(!a.missing&&!played(a.id))add('crate',a,'In '+(C.key==='mine'?'Arnav’s Crate':'your crate')+', and not played front to back yet')});
    var love={};Object.keys(D).forEach(function(id){var s=revScore(jget('ftb:rev:'+id,{}));if(s>=8)love[norm(D[id].artist)]='You gave '+P.clean(D[id].name)+' by '+D[id].artist+' '+scoreTxt(s)+'/10'});
    if(o)o.al.forEach(function(a){var k=norm(a.artist);if(!love[k])love[k]='You listen to '+a.artist+' on Spotify'});
    Object.keys(D).forEach(function(id){if(played(id))return;var a=P.meta(id),w=love[norm(a.artist)],c=crateOf(id);w?add('artist',a,w):add('rest',a,c?'From '+c.title.replace("'",'’')+', and new to you':'New to you')});return G}
  function draw(){var G=pool(),W={top:5,saved:4,crate:3,artist:4,rest:2},L=Object.keys(G).filter(function(k){return G[k].length});if(!L.length){now=null;return}
    var fresh=function(r){return seen.indexOf(r.a.id)<0},M=L.filter(function(k){return G[k].some(fresh)});if(M.length)L=M;else seen=now?[now.a.id]:[];
    var n=Math.random()*L.reduce(function(s,k){return s+W[k]},0),g=L.find(function(k){return (n-=W[k])<0})||L[0],R=G[g].filter(fresh);if(!R.length)R=G[g];
    now=R[Math.floor(Math.random()*R.length)];seen.push(now.a.id);if(seen.length>40)seen.shift()}
  function paintNow(move){var n=q('.now');n.classList.toggle('no',!now);
    if(!now){q('.now .k').textContent='Nothing that short here';q('.now h2').textContent='Try a Longer Time';q('.now .by').textContent='';q('.now img').removeAttribute('src');q('[data-go]').hidden=true;q('.now .line').hidden=true;P.lit(q('.now .lit'),'');return}
    var a=now.a,d=P.db()[a.id],t=d?d.t.length:a.n,m=mins(a);q('[data-go]').hidden=false;q('.now .k').textContent=now.why;q('.now h2').textContent=P.clean(a.name);
    q('.now .by').textContent=[a.artist,t?t+' tracks':'',m?m+' min':''].filter(Boolean).join(', ');var im=q('.now img');im.src=a.cover||'';P.line(q('.now .line'),a.id);P.lit(q('.now .lit'),a.cover);
    if(move&&!matchMedia('(prefers-reduced-motion: reduce)').matches){var E='cubic-bezier(.16,1,.3,1)';q('.now .slv').animate([{transform:'translateX(-9%)',opacity:0},{transform:'none',opacity:1}],{duration:520,easing:E});
      q('.now .dsc').animate([{transform:'translateX(0)'},{transform:'translateX(22%) rotate(40deg)'}],{duration:800,easing:E});
      [].forEach.call(box.querySelectorAll('.now .k,.now h2,.now .by'),function(e,i){e.animate([{transform:'translateY(18px)',opacity:0},{transform:'none',opacity:1}],{duration:480,delay:60+i*50,easing:E,fill:'backwards'})})}}

  /* ---- their Spotify ---- */
  function allowed(){var s=(tok()||{}).scope||'';return EXTRA.split(' ').every(function(x){return s.split(' ').indexOf(x)>=0})}
  async function allow(){sessionStorage.setItem('sabr:bring','1');var v=rnd(64);ls.set('ftb:verifier',v);var ch=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));
    location.href='https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:CID(),response_type:'code',redirect_uri:REDIRECT,scope:SCOPES+' '+EXTRA,code_challenge_method:'S256',code_challenge:ch})}
  var busy=false,all=false;
  async function bring(){if(busy)return;if(!allowed())return allow();busy=true;paintOwn();
    try{var F=new Map(),
        put=function(x,o){if(!x||!x.id||(x.total_tracks||0)<4||x.album_type==='compilation'&&!o.added)return;var a=F.get(x.id)||Object.assign(toAlb(x),{n:x.total_tracks});var I=x.tracks&&x.tracks.items;if(I&&I.length>=x.total_tracks)a.ms=I.reduce(function(s,t){return s+(t.duration_ms||0)},0);F.set(x.id,Object.assign(a,o))},
        top=await api('/me/top/tracks?limit=50&time_range=medium_term'),N={};
      ((top||{}).items||[]).forEach(function(t){if(t&&t.album)(N[t.album.id]=N[t.album.id]||{al:t.album,n:0}).n++});
      Object.keys(N).sort(function(a,b){return N[b].n-N[a].n}).slice(0,24).forEach(function(k){put(N[k].al,{top:N[k].n})});
      var s=await api('/me/albums?limit=50'),items=(s||{}).items||[],tot=(s||{}).total||0;
      /* a big library: one more page, from anywhere in it, so old favourites turn up too */
      if(tot>50){var more=await api('/me/albums?limit=50&offset='+(50+Math.floor(Math.random()*Math.max(1,tot-99)))).catch(function(){return null});items=items.concat((more||{}).items||[])}
      items.forEach(function(i){i&&put(i.album,{added:i.added_at})});
      write('sabr:own',{me:who(),at:Date.now(),al:Array.from(F.values())});seen=[];draw();
      toast(F.size?F.size+' of your albums are here.':'Spotify had no saved albums or top tracks with 4 tracks or more.',5000)}
    catch(e){toast(e&&e.status===429?'Spotify is busy. Try again in a few minutes.':'Couldn’t get your albums from Spotify. Try again.',6000)}
    busy=false;paint(true)}
  function tile(a){return '<li><button type="button" data-put="'+esc(a.id)+'"><img src="'+esc(a.cover||'')+'" alt="" loading="lazy"><b>'+esc(P.clean(a.name))+'</b><span>'+esc(a.artist)+'</span></button></li>'}
  function paintOwn(){var o=own(),h=q('.own');
    if(o&&o.al.length){var L=all?o.al:o.al.slice(0,12);h.innerHTML='<div class="hd"><h2>From Your Spotify</h2><div class="sort"><button type="button" data-own="again"'+(busy?' disabled':'')+'>'+(busy?'Checking Spotify…':'Check again')+'</button><button type="button" data-own="forget">Forget these</button></div></div><ul class="tiles">'+L.map(tile).join('')+'</ul>'+(o.al.length>12&&!all?'<button type="button" class="btn line more" data-own="all">Show all '+o.al.length+'</button>':'');return}
    h.innerHTML='<div class="ask"><img src="/__skin/setup/stop2.webp" alt=""><div><h2>Bring In Your Own Albums</h2><p>'+(DEMO?'Connect Spotify and SABR can pick from the albums you’ve saved and the ones you play most.':'SABR can pick from the albums you’ve saved and the ones you play most. Spotify asks you first. SABR only reads them, and the list stays in this browser.')+'</p><button type="button" class="btn conn" data-own="'+(DEMO?'connect':'bring')+'"'+(busy?' disabled':'')+'>'+(DEMO?'Connect Spotify':busy?'Checking Spotify…':'Bring in my albums')+'<span>→</span></button></div></div>'}

  /* ---- still deciding ---- */
  function paintTrial(){var T=read(TK,{}),L=Object.keys(T).filter(function(id){return !T[id].v&&!has(id)}).sort(function(a,b){return T[b].at-T[a].at}),h=q('.trial');h.hidden=!L.length||!mine();
    h.innerHTML='<h2>Keep or Leave</h2>'+L.map(function(id){var t=T[id],a=t.a,w=ls.get('ftb:prog:'+id);return '<div class="row"><img src="'+esc(a.cover||'')+'" alt=""><div><h3>'+esc(P.clean(a.name))+'</h3><p>'+esc(a.artist)+'</p></div><div><p>'+esc(t.done?(DEMO?'Previewed front to back':'Played front to back'):w||'Not far in yet')+'</p><div class="line sm" data-line="'+id+'"></div></div><div class="ac"><button type="button" class="btn line" data-put="'+id+'">'+(w&&!t.done?'Pick it back up':'Put it on')+'</button><button type="button" class="btn line" data-keep="'+id+'">Keep it</button><button type="button" class="btn line" data-pass="'+id+'">Leave it</button></div></div>'}).join('');[].forEach.call(h.querySelectorAll('[data-line]'),function(e){P.line(e,e.dataset.line,T[e.dataset.line].done)})}

  /* ---- any album ---- */
  var found=[],sq=0;
  q('form').addEventListener('submit',async function(e){e.preventDefault();var t=q('input').value.trim(),n=++sq,note=q('.any .nt'),ul=q('.any ul');if(t.length<2)return;note.textContent='Searching…';ul.innerHTML='';
    try{var r=await api('/search?type=album&limit=10&q='+encodeURIComponent(t));if(n!==sq)return;var I=((r||{}).albums||{}).items||[];found=I.filter(function(a){return a&&(a.total_tracks||0)>=4}).slice(0,6).map(function(a){return Object.assign(toAlb(a),{n:a.total_tracks})});
      ul.innerHTML=found.map(tile).join('');note.textContent=found.length?'':I.length?'Only singles and short EPs came up. SABR plays records with 4 tracks or more.':DEMO?'The demo doesn’t have that one. It has the records in the crates.':'Nothing by that name. Check the spelling, or add the artist.'}
    catch(x){if(n===sq)note.textContent='Couldn’t reach Spotify. Try again.'}});

  box.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset;
    if('go' in d)return now&&put(now.a);if('next' in d){draw();return paintNow(true)}
    if(d.len!=null){limit=+d.len;[].forEach.call(box.querySelectorAll('[data-len]'),function(x){x.setAttribute('aria-pressed',x===b)});draw();return paintNow(true)}
    if(d.put){var a=found.find(function(x){return x.id===d.put})||find(d.put);return a&&put(a)}
    if(d.keep)return keep(d.keep);if(d.pass)return pass(d.pass);
    if(d.own==='bring'||d.own==='again')return bring();if(d.own==='connect')return sabrGo('connect');
    if(d.own==='all'){all=true;return paintOwn()}
    if(d.own==='forget'){localStorage.removeItem('sabr:own');all=false;draw();paint();toast('Forgotten. To take the permission back too, open Apps in your Spotify account.',7000)}});
  function paint(move){if(!now||(read(TK,{})[now.a.id]||{}).v==='pass')draw();paintNow(move);paintTrial();paintOwn()}
  window.sabrYou=function(){paint()};
  if(!box.hidden&&!pg.host.hidden)paint();

  /* back from Spotify's permission page */
  (function(){var s=sessionStorage.getItem('sabr:bring');if(!s||DEMO)return;var t0=Date.now();(function wait(){if(document.body.dataset.view!=='home'||document.body.classList.contains('splashing')||!P.ready()){if(Date.now()-t0<6e4)setTimeout(wait,300);return}
    sessionStorage.removeItem('sabr:bring');sabrGo('you');if(s==='no')toast('No problem. Everything else works the same.',5000);else if(allowed())bring()})()})();
})();
