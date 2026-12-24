/* SABR preview: the real app with the Swiss skin on top. Reads site/, never writes to it.
   node live.js  ->  http://127.0.0.1:8766/?demo=1  */
const h=require('http'),fs=require('fs'),path=require('path');
const HERE=__dirname,SITE=path.resolve(HERE,'../../../../../site');
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.wav':'audio/wav','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.css':'text/css'};
/* light or dark is known before the first paint, so neither the splash nor the page flashes */
const HEAD='<script>document.documentElement.dataset.mode=(function(){try{return localStorage.getItem("sabr:theme")==="light"?"light":"dark"}catch(e){return"dark"}})()</script><link rel="stylesheet" href="/__skin/skin.css"></head>';
function page(s){
  const sp=fs.readFileSync(HERE+'/splash.html','utf8'),a=s.indexOf('<div id="splash"'),b=s.indexOf('<script>',a);
  if(a>0&&b>a)s=s.slice(0,a)+sp+s.slice(b);
  s=s.replace('</head>',()=>HEAD);const i=s.lastIndexOf('</body>'),add='<script src="/__skin/mark.js"></script><script src="/__skin/skin.js"></script>';
  return i<0?s+add:s.slice(0,i)+add+s.slice(i)}
h.createServer((q,r)=>{let p;try{p=decodeURIComponent(q.url.split('?')[0])}catch{r.writeHead(400);return r.end()}
  if(p==='/')p='/index.html';if(p.includes('..')||/\/\./.test(p)){r.writeHead(404);return r.end()}
  if(p==='/api/weather'){q.headers['x-vercel-ip-latitude']='28.6';q.headers['x-vercel-ip-longitude']='77.2';q.headers['x-vercel-ip-city']='Delhi';return require(SITE+'/api/weather.js')(q,r)}
  const f=p.startsWith('/__skin/')?HERE+p.slice(7):SITE+p;
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}
    if(p==='/index.html')d=page(d.toString());
    r.writeHead(200,{'Content-Type':T[path.extname(p).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});r.end(d)})
}).listen(+process.env.PORT||8766,'127.0.0.1',()=>console.log("SABR preview: http://127.0.0.1:"+(process.env.PORT||8766)+"/?demo=1"));
