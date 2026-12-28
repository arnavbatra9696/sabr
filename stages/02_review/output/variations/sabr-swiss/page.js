/* Turns the app's index.html into SABR. Used by live.js (preview) and build.js (deploy). Reads only. */
const fs=require('fs');
module.exports=function(s,{here=__dirname,base='__skin',origin=''}={}){
  const cut=(a,b)=>{if(!s.includes(a))throw new Error('page.js: not found: '+a.slice(0,60));s=s.split(a).join(b)};
  const HEAD='<script>/* said no to the extra permission: still logged in, so drop the error before the app reads it as a failed login */(function(){try{var u=new URL(location.href);if(u.searchParams.get("error")&&sessionStorage.getItem("sabr:bring")){sessionStorage.setItem("sabr:bring","no");history.replaceState(null,"",u.pathname)}}catch(e){}})();document.documentElement.dataset.mode=(function(){try{return localStorage.getItem("sabr:theme")==="light"?"light":"dark"}catch(e){return"dark"}})();(function(){try{var u=new URL(location.href),r=u.searchParams.get("record");if(!r)return;if(/^[A-Za-z0-9]{22}$/.test(r))sessionStorage.setItem("sabr:rec",r);u.searchParams.delete("record");history.replaceState(null,"",u.pathname+u.search+u.hash)}catch(e){}})()</script><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..700&family=Mona+Sans:wdth,wght@125,900&family=Bricolage+Grotesque:opsz,wght@12..96,400..700&family=Anek+Devanagari:wght@500&display=swap"><link rel="stylesheet" href="/'+base+'/skin.css"></head>';
  const a=s.indexOf('<div id="splash"'),b=s.indexOf('<script>',a);if(a<0||b<0)throw new Error('page.js: splash');
  /* the splash shows before any script runs, so its letters get their thickness here, from the same code as the logo */
  const W={};new Function('window','document',fs.readFileSync(here+'/mark.js','utf8'))(W,{querySelectorAll:()=>[]});let sp=fs.readFileSync(here+'/splash.html','utf8');const n=sp.indexOf('spName');
  sp=sp.slice(0,n)+sp.slice(n).replace(/<svg viewBox="0 0 100 100"><path[^>]* d="([^"]+)"\/><\/svg>/g,(m,d)=>'<svg viewBox="0 0 100 '+(100+W.sabrDepth)+'">'+W.sabrSolid(d)+'</svg>');
  s=s.slice(0,a)+sp+s.slice(b);
  /* the name, everywhere a listener reads it. Storage and backup keys keep the old name, so backups still restore */
  s=s.replace(/analog · whole records, front to back/g,'SABR: The Art of Listening').replace("isn't an analog backup","isn't a SABR backup").replace("'analog-crate-'","'sabr-crate-'").replace(":'analog';",":'SABR';")
   .replace(/([>\s"])analog(?=[\s<",']|\?)(?!')/g,'$1SABR').replace(/ analog's requests/g," SABR's requests");
  s=s.replace(/The Shelf · analog/g,'SABR: The Art of Listening');
  cut("No Premium? There's a demo after you pick your three.","No Premium? Hear the demo.");
  /* copy: one name for each thing, no promise the player doesn't keep, and "I" only where Arnav himself is meant */
  cut('Every track on the record, in order. Click one to jump to it','Every track on the record, in order');
  cut('Use Save a backup in your profile now.','Open Your Log and choose Save a backup.');
  cut("I'll reconnect as soon as I can.",'Trying to reconnect.');
  cut("I'll walk you through it.",'SABR walks you through it.');
  cut('<li>Touch your saved music</li>','<li>Change your saved music</li>');
  cut('A turntable for your Spotify.','A record player for your Spotify.');
  /* the anti-skate dial stays at 0, whatever was saved before (see deck.js) */
  cut("let antiSkate=+(ls.get('ftb:as')||2);",'let antiSkate=0;');
  cut("dial($('#antiskate'),{get:()=>antiSkate,set:v=>{antiSkate=v;ls.set('ftb:as',v);paintAS()},step:.25,min:0,max:3,px:8});",'');
  cut('<g id="antiskate" class="hw" transform="translate(904,224)" style="cursor:grab">','<g id="antiskate" transform="translate(904,224)">');
  cut('Try the demo','Hear the demo');cut('Set up the full version','Connect Spotify');
  cut('Set the needle down','Drop the needle');cut('set the needle down','drop the needle');cut('setting the needle down','dropping the needle');
  /* titles and headings are in title case: capitals on the words that matter, small ones like "of" and "to" stay low. Buttons and sentences are not */
  for(const [a,b] of [['>Desktop only, for now<','>Desktop Only, for Now<'],['>Albums, front to back<','>Albums, Front to Back<'],[">You'll need<",">You'll Need<"],[">Three records you'd never skip<",">Three Records You'd Never Skip<"],['>Make your Spotify app<','>Make Your Spotify App<'],['>Connect your Spotify<','>Connect Your Spotify<'],[' can</h2>',' Can</h2>'],[" can't</h2>"," Can't</h2>"],['id="finaleTitle">Played front to back','id="finaleTitle">Played Front to Back'],["DEMO?'Previewed front to back':'Played front to back';","DEMO?'Previewed Front to Back':'Played Front to Back';"],['id="arH">Add a record','id="arH">Add a Record']])cut(a,b);
  /* labels and short captions too. Names are capitalised everywhere, like Side A */
  for(const [a,b] of [['</i>Your three<','</i>Your Three<'],['</i>Your app<','</i>Your App<'],['>A desktop browser<','>A Desktop Browser<'],['>A free Spotify app<','>A Free Spotify App<'],['>Open the Spotify developer dashboard<','>Open the Spotify Developer Dashboard<'],['>Add this redirect URI<','>Add This Redirect URI<'],['>Tick Web API and Web Playback SDK, then save<','>Tick Web API and Web Playback SDK, Then Save<'],['>Paste your Client ID<','>Paste Your Client ID<'],
    ['Top three','Top Three'],['Also played','Also Played'],['Most previewed','Most Previewed'],['Also previewed','Also Previewed'],['How XP works','How XP Works'],['Each minute played through','Each Minute Played Through'],['>First time through a record<','>First Time Through a Record<'],['Needle never lifted, 20 min or more','Needle Never Lifted, 20 Min or More'],['>Every record in a crate<','>Every Record in a Crate<'],
    ['minutes, front to back`,mins','Minutes, Front to Back`,mins'],["'First time through',20","'First Time Through',20"],["'Needle never lifted',Math","'Needle Never Lifted',Math"],['[`Every record in $','[`Every Record in $'],["'Previews only'","'Previews Only'"],["'No XP in the demo'","'No XP in the Demo'"],["'Full plays earn it, with Premium'","'Full Plays Earn It, with Premium'"],['to level ${L.l+1}','to Level ${L.l+1}'],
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
  /* analog's hero photo is hidden here, so don't fetch it first */
  s=s.replace(/<link rel="preload" href="assets\/img\/hero-window\.webp"[^>]*>\r?\n?/,'');
  s=s.replace(/href="assets\/img\/favicon\.svg"/,'href="/'+base+'/favicon.svg"');
  cut('Open SABR on a laptop or desktop to play records front to back.','Open SABR on a laptop or desktop to play records front to back. Then use this phone as the <a href="/remote" style="color:inherit;text-underline-offset:4px">remote</a>.');
  if(origin)s=s.replace(/https:\/\/analog-swart\.vercel\.app\/assets\/img\/share\.png/g,origin+'/'+base+'/share.png').replace(/https:\/\/analog-swart\.vercel\.app\//g,origin+'/');
  s=s.replace('</head>',()=>HEAD);const i=s.lastIndexOf('</body>'),add='<script src="/'+base+'/mark.js"></script><script src="/'+base+'/setup.js"></script><script src="/'+base+'/skin.js"></script>';
  return i<0?s+add:s.slice(0,i)+add+s.slice(i)};
