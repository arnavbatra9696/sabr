/* SABR lamp-and-concrete preview: the real app with skin.css on top. Reads site/, never writes to it.
   node live.js  ->  http://127.0.0.1:8767/?demo=1  */
const h=require('http'),fs=require('fs'),path=require('path');
const HERE=__dirname,SITE=path.resolve(HERE,'../../../../../site');
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.wav':'audio/wav','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.css':'text/css'};
h.createServer((q,r)=>{let p;try{p=decodeURIComponent(q.url.split('?')[0])}catch{r.writeHead(400);return r.end()}
  if(p==='/')p='/index.html';if(p.includes('..')||/\/\./.test(p)){r.writeHead(404);return r.end()}
  fs.readFile(p==='/__skin.css'?HERE+'/skin.css':p==='/__hero.js'?HERE+'/hero.js':SITE+p,(e,d)=>{if(e){r.writeHead(404);return r.end()}
    if(p==='/index.html')d=d.toString().replace(/<\/body>(?![\s\S]*<\/body>)/,'<script src="/__hero.js"></script></body>').replace('</head>',()=>'<link rel="stylesheet" href="/__skin.css"></head>');
    r.writeHead(200,{'Content-Type':T[p==='/__skin.css'?'.css':path.extname(p).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});r.end(d)})
}).listen(+process.env.PORT||8767,'127.0.0.1');
