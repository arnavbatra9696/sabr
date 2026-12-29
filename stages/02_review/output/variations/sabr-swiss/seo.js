/* What search engines and AI assistants read, made as the site builds so it stays in step with the pages:
   about() adds the About page's questions and answers as structured data; sitemap() dates each page by its last commit. */
const fs=require('fs'),cp=require('child_process'),p=require('path');
const U='https://sabr-selects.vercel.app',HERE=__dirname,SITE=p.resolve(HERE,'../../../../../site');
const text=h=>h.replace(/<\/(p|li)>/g,' ').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
exports.about=function(){
  const h=fs.readFileSync(HERE+'/about/index.html','utf8'),qa=[...h.matchAll(/<section><h2>(.*?)<\/h2><div>(.*?)<\/div><\/section>/gs)];
  if(!qa.length)throw new Error('seo.js: no questions on the About page');
  const ld={'@context':'https://schema.org','@type':'FAQPage','@id':U+'/about#questions',url:U+'/about',inLanguage:'en',isPartOf:{'@id':U+'/#site'},about:{'@id':U+'/#app'},
    mainEntity:qa.map(([,q,a])=>({'@type':'Question',name:text(q),acceptedAnswer:{'@type':'Answer',text:text(a)}}))};
  return h.replace('</head>',()=>'<script type="application/ld+json">'+JSON.stringify(ld).replace(/</g,'\\u003c')+'</script>\n</head>');
};
exports.sitemap=function(){
  const pages={'/':[HERE+'/index.html',HERE+'/page.js',HERE+'/seo/home.json'],'/about':[HERE+'/about/index.html'],
    '/records':[HERE+'/about/records.html',HERE+'/records.js',SITE+'/discover.json',SITE+'/index.html',SITE+'/assets/demo.json']};
  const when=f=>{const d=cp.execFileSync('git',['log','-1','--format=%cs','--',...f],{cwd:HERE,encoding:'utf8'}).trim();if(!d)throw new Error('seo.js: no commit for '+f);return d};
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+Object.entries(pages).map(([u,f])=>'<url><loc>'+U+u+'</loc><lastmod>'+when(f)+'</lastmod></url>').join('\n')+'\n</urlset>\n';
};
