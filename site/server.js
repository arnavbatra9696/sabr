const h=require('http'),fs=require('fs'),path=require('path');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml',
  '.wav':'audio/wav','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.css':'text/css','.hdr':'application/octet-stream'};
h.createServer((q,r)=>{
  let p;try{p=decodeURIComponent(q.url.split('?')[0])}catch{r.writeHead(400);return r.end()}
  /* local stand-in for Vercel: it adds the location headers in production, so pretend to be in Delhi */
  if(p==='/api/weather'){q.headers['x-vercel-ip-latitude']='28.6';q.headers['x-vercel-ip-longitude']='77.2';q.headers['x-vercel-ip-city']='Delhi';return require('./api/weather.js')(q,r)}
  if(p==='/')p='/index.html';
  /* never serve parent paths or dotfiles (.env.local, .vercel) */
  if(p.includes('..')||/\/\./.test(p)){r.writeHead(404);return r.end()}
  fs.readFile(__dirname+p,(e,d)=>{
    if(e){r.writeHead(404);return r.end()}
    r.writeHead(200,{'Content-Type':TYPES[path.extname(p).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});
    r.end(d);
  });
}).listen(8765,'127.0.0.1');
