/* The Records page at /records: every album in the crates, as plain HTML that search engines and AI assistants can read.
   Made as the site builds, from the same lists the shelf uses, so it is never out of step. Asks Spotify for nothing. */
const fs=require('fs');
module.exports=function(site,here=__dirname){
  const U='https://sabr-selects.vercel.app',J=f=>JSON.parse(fs.readFileSync(site+'/'+f,'utf8')),DB=J('assets/demo.json').albums,D=J('discover.json');
  const m=fs.readFileSync(site+'/index.html','utf8').match(/const ALBUMS=\[([\s\S]*?)\n\];/);if(!m)throw new Error('records.js: albums');
  const mine=JSON.parse('['+m[1].trim().replace(/,\s*$/,'')+']').map(s=>{const [title,artist,id]=s.split('|');return{title,artist,id}});
  const e=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;').replace(/(\w)'(\w)/g,'$1’$2');
  const full=x=>{const d=DB[x.id];return{...x,year:x.year||(d&&d.date||'').slice(0,4),n:d?d.t.length:0,min:d?Math.round(d.t.reduce((a,t)=>a+t[2],0)/6e4):0}};
  const crates=[['classics','Classics Crate','Records critics keep coming back to.',D.classic],['acclaimed','Acclaimed Crate','Recent albums critics loved.',D.new],['arnav','Arnav’s Crate','The albums Arnav plays, in release order.',mine]]
    .map(([id,t,p,L])=>{L=L.map(full);if(id==='arnav')L.sort((a,b)=>(a.year||'9')-(b.year||'9'));return{id,t,p,L}});
  const row=x=>'<li><div><h3>'+(x.n?'<a href="/?record='+x.id+'">'+e(x.title)+'</a>':e(x.title))+'</h3><p>'+e(x.artist)+'</p></div><p class="nt">'+(x.note?e(x.note):'')+'</p><p class="ln">'+[x.year,x.n&&x.n+(x.n>1?' tracks':' track'),x.min&&x.min+' min'].filter(Boolean).join(', ')+'</p></li>';
  const total=new Set(crates.flatMap(c=>c.L.map(x=>x.id||x.title+x.artist))).size;
  let i=0;const seen=new Set,ld={'@context':'https://schema.org','@type':'CollectionPage','@id':U+'/records',url:U+'/records',name:'The Records in SABR',inLanguage:'en',isPartOf:{'@id':U+'/#site'},about:{'@id':U+'/#app'},
    mainEntity:{'@type':'ItemList',itemListElement:crates.flatMap(c=>c.L).filter(x=>{const k=x.id||x.title+x.artist;return !seen.has(k)&&seen.add(k)}).map(x=>({'@type':'ListItem',position:++i,item:{'@type':'MusicAlbum',name:x.title,byArtist:{'@type':'MusicGroup',name:x.artist},...(x.year&&{datePublished:x.year}),...(x.n&&{numTracks:x.n}),...(x.id&&{sameAs:'https://open.spotify.com/album/'+x.id})}}))}};
  const v={total,nav:crates.map(c=>'<a href="#'+c.id+'">'+c.t+' <span>'+c.L.length+'</span></a>').join(''),ld:JSON.stringify(ld).replace(/</g,'\\u003c'),
    crates:crates.map(c=>'<section class="crate" id="'+c.id+'"><header><h2>'+c.t+'</h2><p>'+c.p+'</p></header><ol>\n'+c.L.map(row).join('\n')+'\n</ol></section>').join('\n')};
  return fs.readFileSync(here+'/about/records.html','utf8').replace(/<!--(\w+)-->/g,(a,k)=>{if(!(k in v))throw new Error('records.js: '+k);return v[k]});
};
