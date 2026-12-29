/* node build.js OUT_DIR  ->  a deployable copy of the app as SABR. Reads site/, writes only OUT_DIR (which must not exist yet). */
const fs=require('fs'),p=require('path'),HERE=__dirname,SITE=p.resolve(HERE,'../../../../../site'),OUT=p.resolve(process.argv[2]||''),ORIGIN='https://sabr-selects.vercel.app';
if(!process.argv[2]||fs.existsSync(OUT)){console.error('give a new folder that does not exist yet');process.exit(2)}
/* never copied: secrets, analog's own Vercel link, scratch folders, the local server */
const SKIP=new Set(['.env.local','.vercel','.claude','.gitignore','__t','server.js']);
fs.mkdirSync(OUT,{recursive:true});
for(const f of fs.readdirSync(SITE))if(!SKIP.has(f))fs.cpSync(p.join(SITE,f),p.join(OUT,f),{recursive:true});
fs.writeFileSync(p.join(OUT,'index.html'),require('./page.js')(fs.readFileSync(p.join(SITE,'index.html'),'utf8'),{origin:ORIGIN}));
fs.writeFileSync(p.join(OUT,'deck3d.js'),require('./deck.js')(fs.readFileSync(p.join(SITE,'deck3d.js'),'utf8')));
fs.mkdirSync(p.join(OUT,'__skin'));
for(const f of ['fonts.css','skin.css','styles.css','index.html','mark.js','skin.js','pages.js','motion.js','remote.js','sound.js','setup.js','film.js','you.js','kern.js','setup','ruido','favicon.svg','icon.png','tab.png','icon-dark.png','share.png','img'])fs.cpSync(p.join(HERE,f),p.join(OUT,'__skin',f),{recursive:true});
/* not used by the site: the design study's covers, and the PNG masters of the WebP plates */
for(const f of ['c','play_top_white.png','play_persp_black.png','play_persp_white.png'])fs.rmSync(p.join(OUT,'__skin/img',f),{recursive:true,force:true});
/* the phone remote: its page at /remote, its relay at /api/remote */
fs.cpSync(p.join(HERE,'remote'),p.join(OUT,'remote'),{recursive:true});fs.cpSync(p.join(HERE,'api'),p.join(OUT,'api'),{recursive:true});
/* the About page at /about, the list of records at /records, and what search engines and AI assistants ask for at the root */
fs.mkdirSync(p.join(OUT,'about'));fs.cpSync(p.join(HERE,'about/page.css'),p.join(OUT,'about/page.css'));fs.writeFileSync(p.join(OUT,'about/index.html'),require('./seo.js').about());
fs.mkdirSync(p.join(OUT,'records'));fs.writeFileSync(p.join(OUT,'records/index.html'),require('./records.js')(SITE));
fs.writeFileSync(p.join(OUT,'sitemap.xml'),require('./seo.js').sitemap());
for(const f of ['robots.txt','llms.txt','app.webmanifest','favicon.ico','googledbb0efc8138fc41d.html'])fs.cpSync(p.join(HERE,'seo',f),p.join(OUT,f));
{const f=p.join(OUT,'vercel.json'),v=JSON.parse(fs.readFileSync(f,'utf8'));/* cancellation: a closed tab's stream ends at once. Without it the relay held it, and counted it as connected, for minutes */
  v.functions={'api/remote.js':{maxDuration:300,supportsCancellation:true}};
  /* the parts the page is built from aren't pages, so they stay out of search results */
  v.headers.push(...[{source:'/__skin/setup/(.*).mp4',has:[{type:'query',key:'v'}]},{source:'/__skin/ruido/chunk-(.*)'}].map(h=>({...h,headers:[{key:'Cache-Control',value:'public, max-age=31536000, immutable'}]})));
  v.headers.push({source:'/__skin/index.html',headers:[{key:'X-Robots-Tag',value:'noindex'}]});fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')}
console.log('built '+OUT);
