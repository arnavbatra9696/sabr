/* Turns the app's index.html into SABR. Used by live.js (preview) and build.js (deploy). Reads only. */
const fs=require('fs');
module.exports=function(s,{here=__dirname,base='__skin',origin=''}={}){
  const cut=(a,b)=>{if(!s.includes(a))throw new Error('page.js: not found: '+a.slice(0,60));s=s.split(a).join(b)};
  const HEAD='<script>document.documentElement.dataset.mode=(function(){try{return localStorage.getItem("sabr:theme")==="light"?"light":"dark"}catch(e){return"dark"}})();(function(){try{var u=new URL(location.href),r=u.searchParams.get("record");if(!r)return;if(/^[A-Za-z0-9]{22}$/.test(r))sessionStorage.setItem("sabr:rec",r);u.searchParams.delete("record");history.replaceState(null,"",u.pathname+u.search+u.hash)}catch(e){}})()</script><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&family=Anek+Devanagari:wght@500&display=swap"><link rel="stylesheet" href="/'+base+'/skin.css"></head>';
  const a=s.indexOf('<div id="splash"'),b=s.indexOf('<script>',a);if(a<0||b<0)throw new Error('page.js: splash');
  s=s.slice(0,a)+fs.readFileSync(here+'/splash.html','utf8')+s.slice(b);
  /* the name, everywhere a listener reads it. Storage and backup keys keep the old name, so backups still restore */
  s=s.replace(/analog · whole records, front to back/g,'SABR: The Art of Listening').replace("isn't an analog backup","isn't a SABR backup").replace("'analog-crate-'","'sabr-crate-'").replace(":'analog';",":'SABR';")
   .replace(/([>\s"])analog(?=[\s<",']|\?)(?!')/g,'$1SABR').replace(/ analog's requests/g," SABR's requests");
  s=s.replace(/The Shelf · analog/g,'SABR: The Art of Listening');
  cut("No Premium? There's a demo after you pick your three.","No Premium? Hear the demo.");
  /* copy: one name for each thing, no promise the player doesn't keep, and "I" only where Arnav himself is meant */
  cut('Every track on the record, in order. Click one to jump to it','Every track on the record, in order');
  cut('Use Save a backup in your profile now.','Open Your log and choose Save a backup.');
  cut("I'll reconnect as soon as I can.",'Trying to reconnect.');
  cut("I'll walk you through it.",'SABR walks you through it.');
  cut('A turntable for your Spotify.','A record player for your Spotify.');
  cut('Try the demo','Hear the demo');cut('Set up the full version','Connect Spotify');
  cut('Set the needle down','Drop the needle');cut('set the needle down','drop the needle');cut('setting the needle down','dropping the needle');
  /* analog's hero photo is hidden here, so don't fetch it first */
  s=s.replace(/<link rel="preload" href="assets\/img\/hero-window\.webp"[^>]*>\r?\n?/,'');
  s=s.replace(/href="assets\/img\/favicon\.svg"/,'href="/'+base+'/favicon.svg"');
  cut('Open SABR on a laptop or desktop to play records front to back.','Open SABR on a laptop or desktop to play records front to back. Then use this phone as the <a href="/remote" style="color:inherit;text-underline-offset:4px">remote</a>.');
  if(origin)s=s.replace(/https:\/\/analog-swart\.vercel\.app\/assets\/img\/share\.png/g,origin+'/'+base+'/share.png').replace(/https:\/\/analog-swart\.vercel\.app\//g,origin+'/');
  s=s.replace('</head>',()=>HEAD);const i=s.lastIndexOf('</body>'),add='<script src="/'+base+'/mark.js"></script><script src="/'+base+'/setup.js"></script><script src="/'+base+'/skin.js"></script>';
  return i<0?s+add:s.slice(0,i)+add+s.slice(i)};
