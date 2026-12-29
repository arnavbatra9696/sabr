/* SABR preview: the real app with the Swiss skin on top. Reads site/, never writes to it.
   node live.js  ->  http://127.0.0.1:8766/?demo=1  */
const h=require('http'),fs=require('fs'),path=require('path');
const HERE=__dirname,SITE=path.resolve(HERE,'../../../../../site');
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.wav':'audio/wav','.mp4':'video/mp4','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.css':'text/css','.txt':'text/plain; charset=utf-8','.xml':'application/xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const page=s=>require('./page.js')(s);
h.createServer((q,r)=>{let p;try{p=decodeURIComponent(q.url.split('?')[0])}catch{r.writeHead(400);return r.end()}
  if(p==='/')p='/index.html';if(p.includes('..')||/\/\./.test(p)){r.writeHead(404);return r.end()}
  if(p==='/api/weather'){q.headers['x-vercel-ip-latitude']='28.6';q.headers['x-vercel-ip-longitude']='77.2';q.headers['x-vercel-ip-city']='Delhi';return require(SITE+'/api/weather.js')(q,r)}
  if(p==='/api/remote')return require('./api/remote.js')(q,r);
  if(p==='/records'){r.writeHead(200,{'Content-Type':T['.html']});return r.end(require('./records.js')(SITE))}
  if(p==='/about'){r.writeHead(200,{'Content-Type':T['.html']});return r.end(require('./seo.js').about())}
  if(p==='/sitemap.xml'){r.writeHead(200,{'Content-Type':T['.xml']});return r.end(require('./seo.js').sitemap())}
  if(p==='/remote')p+='/index.html';
  const f=/^\/(robots\.txt|llms\.txt|app\.webmanifest|favicon\.ico|google[0-9a-f]+\.html)$/.test(p)?HERE+'/seo'+p:/^\/(remote|about)\//.test(p)?HERE+p:p.startsWith('/__skin/')?HERE+p.slice(7):SITE+p;
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}
    if(p==='/index.html')d=page(d.toString());if(p==='/deck3d.js')d=require('./deck.js')(d.toString());
    r.writeHead(200,{'Content-Type':T[path.extname(p).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});r.end(d)})
}).listen(+process.env.PORT||+process.argv[2]||8766,'127.0.0.1',()=>console.log("SABR preview: http://127.0.0.1:"+(process.env.PORT||process.argv[2]||8766)+"/?demo=1"));
