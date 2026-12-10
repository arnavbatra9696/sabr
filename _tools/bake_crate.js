#!/usr/bin/env node
/* bake_crate.js: builds the records Arnav added in his browser into Arnav's Crate on the site (ALBUMS in index.html),
   so every browser, every visitor and the demo get them. Records added in the browser live only in that browser until this runs.

   node _tools/bake_crate.js [INDEX] [BACKUP]
     INDEX   default site/index.html (pass a staging copy's index.html when shipping)
     BACKUP  default: the newest analog-crate*.json in Downloads (saved with "Save a backup" in the profile)

   Only adds: records already in ALBUMS are skipped, nothing is removed. Then bake the demo for the new ones:
     node _tools/bake_demo.js --missing
   and ship index.html + assets/demo.json with _tools/ship.js. */
const fs=require('fs'),p=require('path'),os=require('os');
const ROOT=p.resolve(__dirname,'..');
const F=p.resolve(process.argv[2]||p.join(ROOT,'site/index.html'));
const newest=()=>{const d=p.join(os.homedir(),'Downloads');const fs_=fs.readdirSync(d).filter(f=>/^analog-crate.*\.json$/.test(f)).map(f=>p.join(d,f));
  if(!fs_.length)throw new Error('no analog-crate*.json in '+d+'. Use "Save a backup" in the profile first.');return fs_.sort((a,b)=>fs.statSync(b).mtimeMs-fs.statSync(a).mtimeMs)[0]};
const B=process.argv[3]||newest();
let s=fs.readFileSync(F,'utf8');const d=JSON.parse(fs.readFileSync(B,'utf8'));
if(d.app!=='analog')throw new Error(B+' is not an analog backup');
if(!d.owner)console.log('note: this backup was saved from a visitor profile; its siteList may be empty');
const m=s.match(/const ALBUMS=\[([\s\S]*?)\];/);if(!m)throw new Error('no ALBUMS in '+F);
const cur=JSON.parse('['+m[1]+']'),have=new Set(cur.map(q=>q.split('|')[2]));
/* also take records from the add list itself, in case siteList is missing (older backups) */
const lines=[...(d.siteList||[]),...(d.mine?.add||[]).map(a=>[a.name,a.artist,a.id].join('|'))];
const add=lines.filter(l=>{const id=l.split('|')[2];if(!id||have.has(id))return false;have.add(id);return true});
console.log('backup',p.basename(B),'saved',d.at||'?');
if(!add.length){console.log('nothing new: ALBUMS already has every record in the backup ('+cur.length+')');process.exit(0)}
const body=m[1].replace(/\s+$/,'').replace(/,$/,'');
const rows=[];for(let i=0;i<add.length;i+=3)rows.push('  '+add.slice(i,i+3).map(x=>JSON.stringify(x)).join(','));
s=s.replace(m[0],()=>'const ALBUMS=['+body+',\n'+rows.join(',\n')+'\n];');
const today=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
s=s.replace(/\/\* Arnav's Crate, as of [^:]*: title\|artist\|pinned Spotify album id \*\//,`/* Arnav's Crate, as of ${today}: title|artist|pinned Spotify album id */`);
const n=JSON.parse('['+s.match(/const ALBUMS=\[([\s\S]*?)\];/)[1]+']').length; /* the bake tool reads ALBUMS as JSON: keep it parseable */
fs.writeFileSync(F,s);console.log('added',add.length,'records; ALBUMS now',n);add.forEach(l=>console.log('  + '+l));
