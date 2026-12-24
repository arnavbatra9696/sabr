/* node build.js OUT_DIR  ->  a deployable copy of the app as SABR. Reads site/, writes only OUT_DIR (which must not exist yet). */
const fs=require('fs'),p=require('path'),HERE=__dirname,SITE=p.resolve(HERE,'../../../../../site'),OUT=p.resolve(process.argv[2]||''),ORIGIN='https://sabr-selects.vercel.app';
if(!process.argv[2]||fs.existsSync(OUT)){console.error('give a new folder that does not exist yet');process.exit(2)}
/* never copied: secrets, analog's own Vercel link, scratch folders, the local server */
const SKIP=new Set(['.env.local','.vercel','.claude','.gitignore','__t','server.js']);
fs.mkdirSync(OUT,{recursive:true});
for(const f of fs.readdirSync(SITE))if(!SKIP.has(f))fs.cpSync(p.join(SITE,f),p.join(OUT,f),{recursive:true});
fs.writeFileSync(p.join(OUT,'index.html'),require('./page.js')(fs.readFileSync(p.join(SITE,'index.html'),'utf8'),{origin:ORIGIN}));
fs.mkdirSync(p.join(OUT,'__skin'));
for(const f of ['skin.css','styles.css','index.html','mark.js','skin.js','pages.js','motion.js','sound.js','ruido','favicon.svg','share.png','img'])fs.cpSync(p.join(HERE,f),p.join(OUT,'__skin',f),{recursive:true});
console.log('built '+OUT);
