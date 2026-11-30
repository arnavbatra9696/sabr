const h=require('http'),fs=require('fs');
h.createServer((q,r)=>{
  let p=decodeURIComponent(q.url.split('?')[0]);
  if(p==='/')p='/index.html';
  if(p.includes('..')){r.writeHead(400);return r.end()}
  fs.readFile('.'+p,(e,d)=>{
    if(e){r.writeHead(404);return r.end()}
    r.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html':p.endsWith('.wav')?'audio/wav':'application/octet-stream'});
    r.end(d);
  });
}).listen(8765,'127.0.0.1');
