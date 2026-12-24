/* Turns the app's index.html into SABR. Used by live.js (preview) and build.js (deploy). Reads only. */
const fs=require('fs');
module.exports=function(s,{here=__dirname,base='__skin',origin=''}={}){
  const cut=(a,b)=>{if(!s.includes(a))throw new Error('page.js: not found: '+a.slice(0,60));s=s.split(a).join(b)};
  const HEAD='<script>document.documentElement.dataset.mode=(function(){try{return localStorage.getItem("sabr:theme")==="light"?"light":"dark"}catch(e){return"dark"}})();(function(){try{var u=new URL(location.href),r=u.searchParams.get("record");if(!r)return;if(/^[A-Za-z0-9]{22}$/.test(r))sessionStorage.setItem("sabr:rec",r);u.searchParams.delete("record");history.replaceState(null,"",u.pathname+u.search+u.hash)}catch(e){}})()</script><link rel="stylesheet" href="/'+base+'/skin.css"></head>';
  const a=s.indexOf('<div id="splash"'),b=s.indexOf('<script>',a);if(a<0||b<0)throw new Error('page.js: splash');
  s=s.slice(0,a)+fs.readFileSync(here+'/splash.html','utf8')+s.slice(b);
  /* the name, everywhere a listener reads it. Storage and backup keys keep the old name, so backups still restore */
  s=s.replace(/analog · whole records, front to back/g,'SABR: The Art of Listening').replace("isn't an analog backup","isn't a SABR backup").replace("'analog-crate-'","'sabr-crate-'").replace(":'analog';",":'SABR';")
   .replace(/([>\s"])analog(?=[\s<",']|\?)(?!')/g,'$1SABR').replace(/ analog's requests/g," SABR's requests");
  s=s.replace(/The Shelf · analog/g,'SABR: The Art of Listening');
  cut("No Premium? There's a demo after you pick your three.","No Premium? Hear the demo.");
  s=s.replace(/href="assets\/img\/favicon\.svg"/,'href="/'+base+'/favicon.svg"');
  if(origin)s=s.replace(/https:\/\/analog-swart\.vercel\.app\/assets\/img\/share\.png/g,origin+'/'+base+'/share.png').replace(/https:\/\/analog-swart\.vercel\.app\//g,origin+'/');
  s=s.replace('</head>',()=>HEAD);const i=s.lastIndexOf('</body>'),add='<script src="/'+base+'/mark.js"></script><script src="/'+base+'/skin.js"></script>';
  return i<0?s+add:s.slice(0,i)+add+s.slice(i)};
