#!/usr/bin/env node
/* ship.js: the only way to deploy analog. Stops a deploy from rolling back other sessions' work.

   node _tools/ship.js STAGING --expect "index.html,assets/plates/*" [--go]

   1. Fetches the live copy of every file in STAGING (and every file the last ship recorded).
   2. Lists what differs. Any difference you didn't name in --expect BLOCKS the deploy: it is
      either someone else's unfinished work or an old copy that would roll live back.
   3. With --go and nothing blocked: vercel deploy --prod from STAGING, then re-fetches live until
      every file matches STAGING, writes _shared/live-manifest.json and a line in _shared/deploy-log.md.

   Build STAGING fresh from live each time (never reuse an old staging folder), then apply only your change.
   Without --go it is a dry run. Node 18+, no dependencies. */
const fs=require('fs'),p=require('path'),crypto=require('crypto'),{execSync}=require('child_process');
const LIVE='https://analog-swart.vercel.app/',ROOT=p.resolve(__dirname,'..'),MAN=p.join(ROOT,'_shared/live-manifest.json'),LOG=p.join(ROOT,'_shared/deploy-log.md');
const args=process.argv.slice(2),stage=args[0]&&!args[0].startsWith('--')?p.resolve(args[0]):null,go=args.includes('--go');
const ei=args.indexOf('--expect'),expect=(ei>=0?args[ei+1]||'':'').split(',').map(s=>s.trim()).filter(Boolean);
if(!stage||!fs.existsSync(p.join(stage,'index.html'))){console.error('usage: node _tools/ship.js STAGING --expect "file,dir/*" [--go]');process.exit(2)}
if(!fs.existsSync(p.join(stage,'.vercel/project.json'))){console.error('STAGING has no .vercel/ folder: copy it from site/.vercel');process.exit(2)}

const ignore=(fs.existsSync(p.join(stage,'.vercelignore'))?fs.readFileSync(p.join(stage,'.vercelignore'),'utf8'):'').split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('#'));
const glob=g=>new RegExp('^'+g.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*\*/g,'\u0000').replace(/\*/g,'[^/]*').replace(/\u0000/g,'.*')+'$');
const ignored=f=>f.startsWith('.vercel/')||ignore.some(g=>glob(g).test(f)||glob(g).test(p.basename(f)));
const walk=(d,r='')=>fs.readdirSync(p.join(d,r),{withFileTypes:true}).flatMap(e=>{const f=r?r+'/'+e.name:e.name;return e.isDirectory()?(e.name==='.vercel'?[]:walk(d,f)):[f]}).filter(f=>!ignored(f));
const md5=b=>crypto.createHash('md5').update(b).digest('hex');
const isExpected=f=>expect.some(g=>glob(g).test(f));
async function live(f){for(let i=0;i<3;i++){try{const r=await fetch(LIVE+f.split('/').map(encodeURIComponent).join('/')+'?ship='+Date.now(),{cache:'no-store'});if(r.status===404)return null;if(r.ok)return Buffer.from(await r.arrayBuffer())}catch{}await new Promise(r=>setTimeout(r,800))}throw new Error('could not fetch live '+f)}
const lines=b=>b.toString('utf8').replace(/\r/g,'').split('\n');

(async()=>{
  const files=walk(stage),man=fs.existsSync(MAN)?JSON.parse(fs.readFileSync(MAN,'utf8')):{files:{}};
  const gone=Object.keys(man.files).filter(f=>!files.includes(f));
  let blocked=[],changed=[];
  const allowDrop=args.includes('--allow-removals');
  for(const f of files){
    const s=fs.readFileSync(p.join(stage,f));
    /* config the server never serves (dotfiles, vercel.json): compare with what the last ship recorded */
    if(p.basename(f).startsWith('.')||f==='vercel.json'){
      const was=man.files[f];if(!was||was===md5(s))continue;
      const exp=isExpected(f);changed.push(f);console.log((exp?'  ok     ':'  BLOCK  ')+f+'  (config differs from the last ship)');if(!exp)blocked.push(f);continue}
    const l=await live(f);
    if(l&&l.equals(s))continue;
    let exp=isExpected(f);changed.push(f);
    let note=l?'differs from live':'new file';
    if(l&&/\.(html|js|json|css|md|txt)$/.test(f)){const ls=lines(l),ss=new Set(lines(s)),sl=new Set(ls);
      const gone=ls.filter(x=>x.trim()&&!ss.has(x)),add=lines(s).filter(x=>x.trim()&&!sl.has(x)).length;note+=`: ${add} lines new, ${gone.length} live lines gone`;
      /* a stale copy shows up as many live lines gone: someone's shipped work would be rolled back */
      if(exp&&gone.length>30&&gone.length>add&&!allowDrop){exp=false;note+='. Looks like an old copy that would roll back live work (--allow-removals if intended). First gone lines:\n'+gone.slice(0,5).map(x=>'           - '+x.trim().slice(0,140)).join('\n')}}
    console.log((exp?'  ok     ':'  BLOCK  ')+f+'  ('+note+')');if(!exp)blocked.push(f);
  }
  for(const f of gone){const l=await live(f).catch(()=>null);if(!l)continue;const exp=isExpected(f);
    console.log((exp?'  ok     ':'  BLOCK  ')+f+'  (live has it, STAGING would delete it)');changed.push(f);if(!exp)blocked.push(f)}
  const unused=expect.filter(g=>!changed.some(f=>glob(g).test(f)));
  if(unused.length)console.log('  note   --expect matched nothing for: '+unused.join(', ')+' (already live, or not in STAGING)');
  if(!changed.length){console.log('STAGING matches live. Nothing to deploy.');return}
  if(blocked.length){console.log(`\nBLOCKED: ${blocked.length} file(s) differ from live but aren't in --expect.\nPut the live version back in STAGING, or add them to --expect if you really mean to change them.`);process.exit(1)}
  if(!go){console.log('\nDry run passed. Add --go to deploy.');return}

  console.log('\nDeploying…');
  const out=execSync('vercel deploy --prod --yes',{cwd:stage,encoding:'utf8',stdio:['ignore','pipe','pipe']});
  const url=(out.match(/https:\/\/analog-[a-z0-9]+-[a-z0-9]+\.vercel\.app/)||[''])[0];
  console.log('Deployed '+url+'. Checking live…');
  let bad=[];for(let t=0;t<6;t++){bad=[];for(const f of changed){if(!files.includes(f))continue;const l=await live(f).catch(()=>null);if(!l||!l.equals(fs.readFileSync(p.join(stage,f))))bad.push(f)}if(!bad.length)break;await new Promise(r=>setTimeout(r,5000))}
  if(bad.length){console.log('LIVE DOES NOT MATCH for: '+bad.join(', ')+'\nIf a rollback happened earlier, run: vercel promote '+url+' --yes (from STAGING)');process.exit(1)}
  const m={at:new Date().toISOString(),deployment:url,files:Object.fromEntries(files.map(f=>[f,md5(fs.readFileSync(p.join(stage,f)))]))};
  fs.writeFileSync(MAN,JSON.stringify(m,null,1));
  fs.appendFileSync(LOG,`- ${m.at} ${url} changed: ${changed.join(', ')}\n`);
  console.log('Live matches STAGING. Manifest and deploy log updated.');
})().catch(e=>{console.error(e.message);process.exit(1)});
