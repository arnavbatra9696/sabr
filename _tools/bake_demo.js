/* Bakes site/assets/demo.json for analog's no-Premium demo.
   Reads the pinned album ids in site/index.html (ALBUMS) and site/discover.json, then pulls each album's
   tracklist, sleeve and 30-second preview links from Spotify's public embed page (no login), and the
   release year from the public album page. Never uses iTunes.
   Run from the workspace root:  node _tools/bake_demo.js */
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),site=path.join(root,'site');
const html=fs.readFileSync(path.join(site,'index.html'),'utf8');
const ALBUMS=JSON.parse('['+html.match(/const ALBUMS=\[([\s\S]*?)\];/)[1]+']');
const disc=JSON.parse(fs.readFileSync(path.join(site,'discover.json'),'utf8'));
const ids=[...new Set([...ALBUMS.map(q=>q.split('|')[2]),...Object.values(disc).filter(Array.isArray).flat().map(x=>x.id)].filter(Boolean))];
const UA={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36','Accept-Language':'en'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function get(u){for(let i=0;i<4;i++){try{const r=await fetch(u,{headers:UA});if(r.ok)return r.text();if(r.status===404)return null}catch{}await sleep(1500*(i+1))}return null}
const hash=u=>(u||'').split('/').pop();
async function one(id){
  const t=await get('https://open.spotify.com/embed/album/'+id);if(!t)throw new Error('embed '+id);
  const e=JSON.parse(t.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)[1]).props.pageProps.state.data.entity;
  const img=(e.visualIdentity?.image||[]).sort((a,b)=>b.maxWidth-a.maxWidth)[0]?.url;
  let date=e.releaseDate?.isoString?.slice(0,10)||'';
  /* the album embed leaves the date out; its first track's embed carries the album's release date */
  if(!date&&e.trackList[0]){const p=await get('https://open.spotify.com/embed/track/'+hash(e.trackList[0].uri.replace(/:/g,'/')));
    try{date=JSON.parse(p.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)[1]).props.pageProps.state.data.entity.releaseDate?.isoString?.slice(0,10)||''}catch{}}
  return {name:e.name,artist:e.subtitle,date,cover:img?'https://i.scdn.co/image/'+hash(img):'',
    t:e.trackList.map(x=>[x.title,hash(x.uri.replace(/:/g,'/')),x.duration,x.isExplicit?1:0,x.subtitle,x.audioPreview?hash(x.audioPreview.url):''])};
}
(async()=>{
  /* --missing: keep every album already in demo.json as it is, fetch only the ones it lacks */
  const keep=process.argv.includes('--missing')?(()=>{try{return JSON.parse(fs.readFileSync(path.join(site,'assets','demo.json'),'utf8')).albums||{}}catch{return {}}})():{};
  const out={...keep},bad=[];let n=0;
  const q=ids.filter(id=>!keep[id]);if(Object.keys(keep).length)console.log(`keeping ${Object.keys(keep).length}, fetching ${q.length}`);
  await Promise.all([0,1,2].map(async()=>{while(q.length){const id=q.shift();
    try{out[id]=await one(id)}catch(e){bad.push(id)}
    process.stdout.write(`\r${++n}/${ids.length-Object.keys(keep).length}`);await sleep(250)}}));
  /* each preview's real length: they are 96 kbps CBR MP3s, so bytes give seconds. Many run short of 30 s */
  const all=Object.entries(out).filter(([id])=>!keep[id]).flatMap(([,a])=>a.t).filter(x=>x[5]);let k=0;
  await Promise.all([0,1,2,3,4,5].map(async()=>{while(all.length){const x=all.shift();
    for(let i=0;i<3;i++){try{const r=await fetch('https://p.scdn.co/mp3-preview/'+x[5],{method:'HEAD'});const n=+r.headers.get('content-length');if(n){x[6]=Math.round(n*8/96000*10)/10;break}}catch{}await sleep(800)}
    if(++k%100===0)process.stdout.write(`\rpreviews ${k}`)}}));
  const ordered={};ids.forEach(id=>{if(out[id])ordered[id]=out[id]});
  fs.writeFileSync(path.join(site,'assets','demo.json'),JSON.stringify({baked:new Date().toISOString().slice(0,10),albums:ordered}));
  const noPrev=Object.entries(ordered).filter(([,a])=>a.t.some(x=>!x[5])).map(([id,a])=>a.name+' ('+a.t.filter(x=>!x[5]).length+' tracks)');
  const noDate=Object.entries(ordered).filter(([,a])=>!a.date).map(([,a])=>a.name);
  console.log(`\nbaked ${Object.keys(ordered).length}/${ids.length}`);
  if(bad.length)console.log('failed:',bad.join(' '));
  if(noPrev.length)console.log('missing previews:',noPrev.join('; '));
  if(noDate.length)console.log('no date:',noDate.join('; '));
})();
