/* Renders the camera flight behind SABR's setup (sign-in) steps, from SABR's own 3D deck.
   node bake-setup.js  ->  open http://127.0.0.1:8770/?demo=1 , start a record, then run  await BAKE()  in the console.
   It writes setup/{000..}.webp (the flight) and setup/stop{1..4}.webp (the four close-ups at full size), and setup/flight.json.
   Every frame is the average of many renders with the lens and the clock nudged, so the blur is real: depth of field and motion. */
const h=require('http'),fs=require('fs'),path=require('path'),HERE=__dirname,SITE=path.resolve(HERE,'../../../../../site'),OUT=path.join(HERE,'setup');
fs.mkdirSync(OUT,{recursive:true});
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.css':'text/css'};
/* the wordmark on the label is the site's own (mark.js) */
const W={};new Function('window','document',fs.readFileSync(path.join(HERE,'mark.js'),'utf8'))(W,{querySelectorAll:()=>[]});
const HOOK=()=>'const WORD='+JSON.stringify(W.sabrWord)+';\n'+fs.readFileSync(path.join(HERE,'bake-setup-scene.js'),'utf8')+'\n'+fs.readFileSync(path.join(HERE,'bake-intro-scene.js'),'utf8')+'\nrequestAnimationFrame(frame);\n}';
h.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';if(p.includes('..')){r.writeHead(404);return r.end()}
  if(q.method==='POST'&&/^\/__bake\/[a-z0-9_]+\.(webp|json|mp4)$/.test(p)){const b=[];q.on('data',c=>b.push(c)).on('end',()=>{fs.writeFileSync(path.join(OUT,p.slice(8)),Buffer.concat(b));r.end('ok')});return}
  fs.readFile(SITE+p,(e,d)=>{if(e){r.writeHead(404);return r.end()}
    if(p==='/deck3d.js'){let s=d.toString();const cut=(a,b)=>{if(!a.test(s))throw new Error('deck3d.js changed: '+a);s=s.replace(a,b)};
      cut(/function frame\(now\)\{/,()=>'function frame(now){if(window.HOLD)return requestAnimationFrame(frame);');cut(/requestAnimationFrame\(frame\);\s*\}\s*$/,HOOK);d=s}
    r.writeHead(200,{'Content-Type':T[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});r.end(d)})
}).listen(8770,'127.0.0.1',()=>console.log('bake: http://127.0.0.1:8770/?demo=1'));
