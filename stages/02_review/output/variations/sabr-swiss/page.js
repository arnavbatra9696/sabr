/* Turns the app's index.html into SABR. Used by live.js (preview) and build.js (deploy). Reads only. */
const fs=require('fs');
module.exports=function(s,{here=__dirname,base='__skin',origin=''}={}){
  /* the films' own fingerprint goes in their address, so a browser keeps them for good and still gets a new one the day they change (build.js sets the header) */
  const md=require('crypto').createHash('md5');for(const m of ['dark','light'])for(const h of ['','_hd'])md.update(fs.readFileSync(here+'/setup/intro_'+m+h+'.mp4'));const film=md.digest('hex').slice(0,8);
  const cut=(a,b)=>{if(!s.includes(a))throw new Error('page.js: not found: '+a.slice(0,60));s=s.split(a).join(b)};
  const HEAD='<script>/* said no to the extra permission: still logged in, so drop the error before the app reads it as a failed login */(function(){try{var u=new URL(location.href);if(u.searchParams.get("error")&&sessionStorage.getItem("sabr:bring")){sessionStorage.setItem("sabr:bring","no");history.replaceState(null,"",u.pathname)}}catch(e){}})();document.documentElement.dataset.mode=(function(){try{return localStorage.getItem("sabr:theme")==="light"?"light":"dark"}catch(e){return"dark"}})();(function(){try{var u=new URL(location.href),r=u.searchParams.get("record");if(!r)return;if(/^[A-Za-z0-9]{22}$/.test(r))sessionStorage.setItem("sabr:rec",r);u.searchParams.delete("record");history.replaceState(null,"",u.pathname+u.search+u.hash)}catch(e){}})()</script><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="/'+base+'/fonts.css"><link rel="preload" href="https://fonts.gstatic.com/s/hankengrotesk/v12/ieVn2YZDLWuGJpnzaiwFXS9tYtpd59A.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="https://fonts.gstatic.com/s/monasans/v4/o-0mIpQmx24alC5A4PNB6Ryti20_6n1iPErcz6L1SoM-jCpoiyBUBO9a6VI.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/'+base+'/skin.css"></head>';
  const a=s.indexOf('<div id="splash"'),b=s.indexOf('<script>',a);if(a<0||b<0)throw new Error('page.js: splash');
  /* the splash shows before any script runs, so the wordmark is put in here, a letter to a span so they rise in turn */
  const W={};new Function('window','document',fs.readFileSync(here+'/mark.js','utf8'))(W,{querySelectorAll:()=>[]});const X=[[0,300],[320,330],[670,330],[1020,330]];
  /* the steel icon is written into the page too, so it's there on the first frame. The app still turns .spDisc, which is empty: the icon stays upright */
  const steel=['dark','light'].map(m=>'<img class="spS '+m+'" alt="" src="data:image/webp;base64,'+fs.readFileSync(here+'/splash-'+m+'.webp','base64')+'">').join('');
  const sp=fs.readFileSync(here+'/splash.html','utf8').replace('<!--steel-->',()=>steel).replace('<!--word-->',()=>W.sabrWord.map((d,i)=>'<span><svg viewBox="'+X[i][0]+' 0 '+X[i][1]+' 244"><path fill="currentColor" fill-rule="evenodd" d="'+d+'"/></svg></span>').join(''));
  s=s.slice(0,a)+sp+s.slice(b);
  /* the name, everywhere a listener reads it. Storage and backup keys keep the old name, so backups still restore */
  s=s.replace(/analog · whole records, front to back/g,'SABR: The Art of Listening').replace("isn't an analog backup","isn't a SABR backup").replace("'analog-crate-'","'sabr-crate-'").replace(":'analog';",":'SABR';")
   .replace(/([>\s"])analog(?=[\s<",']|\?)(?!')/g,'$1SABR').replace(/ analog's requests/g," SABR's requests");
  s=s.replace(/The Shelf · analog/g,'SABR: The Art of Listening');
  /* the owner's call, 2026-12-28: SABR's own words never say "front to back" or "a record player for Spotify" */
  cut('A record player for Spotify that plays albums front to back, the way they were sequenced. Pull a record from the crate and it plays straight through, no skipping.','SABR is a turntable in your browser. Whole albums play in order through Spotify, and each side stops until you turn the record over. No skipping, no scrubbing.');
  cut('A record player for Spotify that plays albums front to back, no skipping.','SABR plays an album in order and stops at the end of each side until you turn the record over.');
  cut("name:'Front to Back',getOAuthToken","name:'SABR',getOAuthToken");
  cut('played front to back`','played to the end`');cut(' record front to back`',' record, played to the end`');cut('${C.title}, front to back`','${C.title}, played to the end`');
  cut("'● Previewed front to back':'● Played front to back'","'● Previewed to the End':'● Played to the End'");cut("'Previewed front to back':'Played front to back',{body:","'Previewed to the End':'Played to the End',{body:");
  cut('That was ${album.name}, front to back. ','That was ${album.name}. ');
  cut('<h1>Whole records, front to back</h1>','<h1>The Art of Listening</h1>');
  cut('content="#0b0a09"','content="#0a0a0a"');
  s=s.replace(/icon:'assets\/img\/favicon\.svg'/g,"icon:'/"+base+"/icon'+(matchMedia('(prefers-color-scheme: dark)').matches?'-dark':'')+'.png'");
  cut("No Premium? There's a demo after you pick your three.","No Premium? Hear the demo.");
  /* copy: one name for each thing, no promise the player doesn't keep, and "I" only where Arnav himself is meant */
  cut('Every track on the record, in order. Click one to jump to it','Every track on the record, in order');
  cut('Use Save a backup in your profile now.','Open Your Log and choose Save a backup.');
  cut("I'll reconnect as soon as I can.",'Trying to reconnect.');
  cut("I'll walk you through it.",'SABR walks you through it.');
  cut('<li>Touch your saved music</li>','<li>Change your saved music</li>');
  cut('A turntable for your Spotify. Pull a record, set the needle down, and the whole album plays in order.','Pull a record, drop the needle, and the album plays in order. At the end of a side, you turn the record over.');
  /* the anti-skate dial stays at 0, whatever was saved before (see deck.js) */
  cut("let antiSkate=+(ls.get('ftb:as')||2);",'let antiSkate=0;');
  cut("dial($('#antiskate'),{get:()=>antiSkate,set:v=>{antiSkate=v;ls.set('ftb:as',v);paintAS()},step:.25,min:0,max:3,px:8});",'');
  cut('<g id="antiskate" class="hw" transform="translate(904,224)" style="cursor:grab">','<g id="antiskate" transform="translate(904,224)">');
  cut('Try the demo','Hear the demo');cut('Set up the full version','Connect Spotify');
  cut('Set the needle down','Drop the needle');cut('setting the needle down','dropping the needle');
  /* titles and headings are in title case: capitals on the words that matter, small ones like "of" and "to" stay low. Buttons and sentences are not */
  for(const [a,b] of [['>Desktop only, for now<','>Desktop Only, for Now<'],['>Albums, front to back<','>Put a Record On and Take Your Time<'],[">You'll need<",">You'll Need<"],[">Three records you'd never skip<",">Three Records You'd Never Skip<"],['>Make your Spotify app<','>Make Your Spotify App<'],['>Connect your Spotify<','>Connect Your Spotify<'],[' can</h2>',' Can</h2>'],[" can't</h2>"," Can't</h2>"],['id="finaleTitle">Played front to back','id="finaleTitle">Played to the End'],["DEMO?'Previewed front to back':'Played front to back';","DEMO?'Previewed to the End':'Played to the End';"],['id="arH">Add a record','id="arH">Add a Record']])cut(a,b);
  /* labels and short captions too. Names are capitalised everywhere, like Side A */
  for(const [a,b] of [['</i>Your three<','</i>Your Three<'],['</i>Your app<','</i>Your App<'],['>A desktop browser<','>A Desktop Browser<'],['>A free Spotify app<','>A Free Spotify App<'],['>Open the Spotify developer dashboard<','>Open the Spotify Developer Dashboard<'],['>Add this redirect URI<','>Add This Redirect URI<'],['>Tick Web API and Web Playback SDK, then save<','>Tick Web API and Web Playback SDK, Then Save<'],['>Paste your Client ID<','>Paste Your Client ID<'],
    ['Top three','Top Three'],['Also played','Also Played'],['Most previewed','Most Previewed'],['Also previewed','Also Previewed'],['How XP works','How XP Works'],['Each minute played through','Each Minute Played Through'],['>First time through a record<','>First Time Through a Record<'],['Needle never lifted, 20 min or more','Needle Never Lifted, 20 Min or More'],['>Every record in a crate<','>Every Record in a Crate<'],
    ['minutes, front to back`,mins','Minutes, Played Through`,mins'],["'First time through',20","'First Time Through',20"],["'Needle never lifted',Math","'Needle Never Lifted',Math"],['[`Every record in $','[`Every Record in $'],["'Previews only'","'Previews Only'"],["'No XP in the demo'","'No XP in the Demo'"],["'Full plays earn it, with Premium'","'Full Plays Earn It, with Premium'"],['to level ${L.l+1}','to Level ${L.l+1}'],
    ["'Empty for now'","'Empty for Now'"],['On the platter','On the Platter'],['× in the demo`','× in the Demo`'],["'Not previewed yet'","'Not Previewed Yet'"],["'This one is still playing':'Stop this record?'","'This One Is Still Playing':'Stop This Record?'"],["t:'First spin'","t:'First Spin'"],["t:'Back for more'","t:'Back for More'"],["t:'After hours'","t:'After Hours'"],["t:'No lifts'","t:'No Lifts'"],["t:'Crate cleared'","t:'Crate Cleared'"],
    ['the end of side A,','the end of Side A,'],['seconds, side A, then side B.','seconds, Side A, then Side B.'],["'Good '+part","'Good '+Part"],["'Sunday')+' morning'","'Sunday')+' Morning'"],["'Rainy '+part","'Rainy '+Part"]])cut(a,b);
  for(const g of ['Been a while','Welcome back','Up late','Still up','Late one','Early start','Night session','Friday night','Snow day','Back for more'])cut("N('"+g+"')","N('"+g.replace(/ (?!a |for )[a-z]/g,m=>m.toUpperCase())+"')");
  s=s.replace(/^const WX=\{.*$/m,l=>l.replace(/ [a-z]/g,m=>m.toUpperCase()));
  /* curly apostrophes in SABR's own words. Album names stay as Spotify gives them, so the list of records is stepped over */
  {const a=s.indexOf('const ALBUMS=['),b=s.indexOf('\n];',a);if(a<0||b<0)throw new Error('page.js: albums');
    const q=t=>t.replace(/([A-Za-z])\\?'(s|t|re|ll|ve|d|m)(?=[\s.,:;?!<]+[^\s=]|["`])/g,'$1’$2');s=q(s.slice(0,a))+s.slice(a,b)+q(s.slice(b))}
  /* lyrics: SABR picks the LRCLIB entry with remote/lyrics.js, which the phone remote uses too. The old picks are cleared from the browser once */
  {const a=s.indexOf("  const H={},name=lyrClean(t.title)"),b=s.indexOf("  const d=j?.syncedLyrics?{kind:'synced'",a);if(a<0||b<0)throw new Error('page.js: lyrics');
    s=s.slice(0,a)+"  const {j,answered}=await sabrWords({title:t.title,name:lyrClean(t.title),artist:(t.artists?.[0]||album?.artist||'').split(',')[0].trim(),who:(t.artists||[]).join(',')||album?.artist||'',album:album?.name||'',dur:t.dur,want},\n    async(q,path)=>{try{const r=await fetch('https://lrclib.net/api/'+path+'?'+new URLSearchParams(q),{signal:AbortSignal.timeout(6000)});return r.ok?await r.json():r.status===404?null:undefined}catch{return undefined}},lyrVer);\n"+s.slice(b)}
  cut('async function lyrGet(t){',fs.readFileSync(here+'/remote/lyrics.js','utf8')+'async function lyrGet(t){');
  cut('ftb:lyrc4:','ftb:lyrc5:');cut('ftb:lyrIdx4','ftb:lyrIdx5');cut("['ftb:lyrIdx3','ftb:lyrc3:']","['ftb:lyrIdx3','ftb:lyrc3:'],['ftb:lyrIdx4','ftb:lyrc4:']");cut('lyrc4?:|','lyrc[45]?:|');
  /* the login is renewed once an hour, and Spotify's renewal token works once. Requests that found it stale together each sent it, and all but the first
     failed as if you had been logged out. Now one renews, in one tab, and the rest use what it got */
  cut('async function getToken(){','let renewing=null;const oneTab=f=>navigator.locks?navigator.locks.request("sabr-token",f):f();\nasync function getToken(){');
  cut("if(Date.now()>t.exp)await tokenReq({grant_type:'refresh_token',refresh_token:t.refresh});","if(Date.now()>t.exp)await(renewing||=oneTab(async()=>{const n=tok();if(n&&Date.now()>n.exp)await tokenReq({grant_type:'refresh_token',refresh_token:n.refresh})}).finally(()=>{renewing=null}));");
  /* analog's hero photo is hidden here, so don't fetch it first */
  s=s.replace(/<link rel="preload" href="assets\/img\/hero-window\.webp"[^>]*>\r?\n?/,'');
  s=s.replace(/href="assets\/img\/favicon\.svg"[^>]*>/,'href="/'+base+'/tab.png" type="image/png"><link rel="apple-touch-icon" href="/'+base+'/icon-dark.png"><script>/* light steel for a dark screen, dark steel for a light one */if(matchMedia("(prefers-color-scheme: dark)").matches)document.querySelector("link[rel=apple-touch-icon]").href="/'+base+'/icon.png"</script>');
  /* search engines read the page as a phone does, so this notice says what SABR is and links to the About page */
  cut('<div id="desktopOnly" role="note"><div>','<div id="desktopOnly" role="note"><div><i class="steel" aria-hidden="true"></i>');
  cut('Open SABR on a laptop or desktop to play records front to back.','SABR is a turntable in your browser. Whole albums play in order, one side at a time.</p><p style="margin-top:12px">Open SABR on a laptop or desktop to play records. Then use this phone as the <a href="/remote" style="color:inherit;text-underline-offset:4px">remote</a>. <a href="/about" style="color:inherit;text-underline-offset:4px">About SABR</a> or <a href="/records" style="color:inherit;text-underline-offset:4px">see the records</a>.');
  if(origin)s=s.replace(/https:\/\/analog-swart\.vercel\.app\/assets\/img\/share\.png/g,origin+'/'+base+'/share.png?v=2').replace(/https:\/\/analog-swart\.vercel\.app\//g,origin+'/');
  /* analog's two typefaces are never on SABR's first screen: don't fetch them early, and have the splash wait for the one it is set in */
  cut('<link rel="preload" href="assets/fonts/spacegrotesk/space-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>','');
  cut('<link rel="preload" href="assets/fonts/ebgaramond/eb-garamond-latin-600-italic.woff2" as="font" type="font/woff2" crossorigin>','');
  cut(`load('italic 500 64px "EBG Italic"')`,`load('500 15px "Hanken Grotesk"')`);
  /* the splash fades where it is. Someone who won't see the sign-in panel (signed in, or in the demo) then gets the film (intro.js): one quick move over the
     deck that lands on the hero. Straight from the panel (the demo button, or back from Spotify) there is no second splash, only the film. If it can't
     load in time, or motion is reduced, the first sign-in close-up stands in for it. A click or a key moves on as soon as the page is ready */
  cut("skip=/[?&](code|error)=/.test(location.search)||!!(o&&o!=='\"\"'&&o.length>2)}catch(e){}",
    "const q=new URLSearchParams(location.search),d=q.get('demo'),back=q.has('code');skip=q.has('error')||!back&&!!(o&&o!=='\"\"'&&o.length>2);only=back||!!sessionStorage.getItem('ftb:demoNew');"+
    "vis=!q.has('bye')&&innerWidth>=900&&(only||(d?d!=='0':!!localStorage.getItem('ftb:demo'))||(localStorage.getItem('ftb:tok')||'').length>4)}catch(e){}");
  cut("const S=document.getElementById('splash');let skip=false;","const S=document.getElementById('splash');let skip=false,vis=false,only=false;");
  cut("const B=document.body;B.classList.add('splashing');",`const B=document.body;B.classList.add('splashing');
  ${fs.readFileSync(here+'/intro.js','utf8').replace("'.mp4'",()=>"'.mp4?v="+film+"'")}
  const V=S.querySelector('.spVis'),I=V.querySelector('img');let seen=0,hurry=false,film=null,pic=null;
  if(only)S.classList.add('only');`);
  cut("let done=false;const out=()=>{if(done)return;done=true;S.classList.add('out');B.classList.remove('splashing');\n    removeEventListener('keydown',out,true);setTimeout(()=>{spin&&spin.cancel();spin=null;S.remove()},600)};",
`if(vis){const late=ms=>new Promise(r=>setTimeout(r,ms,false));I.src='/${base}/setup/stop1.webp';const still=I.decode().then(()=>true,()=>false);
    if(!rm){B.classList.add('filming');film=sabrIntro(V,'/${base}/setup/');pic=Promise.race([film.ready,late(4200)]).then(ok=>{if(!ok){film.stop();film=null;B.classList.remove('filming')}return ok||Promise.race([still,late(1500)])})}else pic=Promise.race([still,late(4000)])}
  const lift=()=>{if(film)film.stop();S.classList.add('out');B.classList.remove('splashing');setTimeout(()=>B.classList.remove('filming'),film?1100:0);removeEventListener('keydown',out,true);setTimeout(()=>{spin&&spin.cancel();spin=null;S.remove()},600)};
  let done=false;const out=e=>{if(done){if(e)hurry=true;return}done=true;if(!vis)return lift();
    const show=()=>{S.classList.add('vis');if(film)S.classList.add('film')};
    /* the film starts once the page behind it is built and quiet, so nothing makes it stutter. Straight from the panel, its first frame shows meanwhile */
    const calm=()=>new Promise(r=>{const a=performance.now();(function f(){if(B.dataset.view&&document.readyState==='complete'||performance.now()-a>3000)return (window.requestIdleCallback||setTimeout)(r,{timeout:600});setTimeout(f,40)})()});
    pic.then(ok=>{if(ok&&only&&B.dataset.view!=='gate')show();return film?calm().then(()=>ok):ok}).then(ok=>{if(B.dataset.view==='gate')return lift();if(ok){show();seen=performance.now()}
      let landed=false;if(film)film.play(()=>landed=true);
      const wait=()=>{const t=performance.now()-t0,up=B.dataset.view;if(up&&(!ok||hurry||up==='gate'||(film?landed:performance.now()-seen>1900))||t>14000)lift();else setTimeout(wait,16)};wait()})};
  if(only)out();`);
  /* the 3D player is heavy to start, so it waits for the film to finish */
  cut("return v==='home'||v==='player'};","return v==='player'||v==='home'&&!document.body.classList.contains('filming')};");
  cut("soon()}}).observe(document.body,{attributes:true,attributeFilter:['data-view']});})();","soon()}}).observe(document.body,{attributes:true,attributeFilter:['data-view','class']});})();");
  /* for search engines and AI assistants: see seo/ and seo.js. The page title says what SABR is; link previews keep the tagline */
  cut('<title>SABR: The Art of Listening</title>','<title>SABR: A Turntable in Your Browser</title>');
  /* without JavaScript the app can't start. This says what SABR is, to people and to AI crawlers that don't run it */
  cut('<body class="dark">','<body class="dark"><noscript><div style="position:fixed;inset:0;z-index:99999;overflow:auto;padding:48px 24px;background:#0a0a0a;color:#f2f2f0;font:400 17px/1.5 system-ui,sans-serif"><div style="max-width:60ch;margin:auto"><h1 style="font:800 40px/1.1 system-ui,sans-serif;margin:0 0 16px">SABR</h1><p>SABR is a virtual turntable in your browser. You pull a record from a crate, drop the needle, and the whole album plays in order through Spotify. At the end of a side it stops until you turn the record over.</p><p>There is no skip button and no scrubbing. SABR is free. Full playback needs a desktop browser and Spotify Premium. The demo needs neither Premium nor a login, and plays a preview of each track.</p><p>SABR needs JavaScript to play. <a href="/about" style="color:inherit">About SABR</a>. <a href="/records" style="color:inherit">See the records</a>.</p></div></div></noscript>');
  cut('<meta name="twitter:card"','<meta property="og:image:alt" content="The steel SABR icon and wordmark beside a needle on a record"><meta name="twitter:card"');
  s=s.replace('</head>',()=>'<link rel="manifest" href="/app.webmanifest"><script type="application/ld+json">'+JSON.stringify(JSON.parse(fs.readFileSync(here+'/seo/home.json','utf8')))+'</script></head>');
  s=s.replace('</head>',()=>HEAD);const i=s.lastIndexOf('</body>'),add='<script src="/'+base+'/mark.js"></script><script src="/'+base+'/setup.js"></script><script src="/'+base+'/skin.js"></script>';
  return i<0?s+add:s.slice(0,i)+add+s.slice(i)};
