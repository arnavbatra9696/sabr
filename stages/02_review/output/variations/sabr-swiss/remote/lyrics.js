/* Which LRCLIB entry goes with a song. One copy for both screens: page.js puts it in SABR's page, and the phone remote loads it before karaoke.js.
   t: title as Spotify has it, name (cleaned), artist (the first), who (all of them), album, dur in seconds, want ('explicit', 'clean' or '').
   ask(params,path) gives LRCLIB's reply, null for "not found", or undefined when there was no answer. ver(entry) says which version its words are.
   Returns {j: the entry or null, answered: how many replies came}. */
async function sabrWords(t,ask,ver){
  const flat=s=>(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase(),bare=s=>s.replace(/\s*[\(\[].*$/,'').trim();
  const squash=s=>flat(s).replace(/[^\p{L}\p{N}]/gu,''),words=s=>flat(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const has=x=>!!x&&!!(x.syncedLyrics||x.plainLyrics||x.instrumental),sung=x=>!!x&&!!(x.syncedLyrics||x.plainLyrics);
  /* timed words are only timed if they have stamps that fit this recording. If not, they are shown untimed */
  const tidy=x=>{if(!x||!x.syncedLyrics)return x;let last=-1;for(const l of x.syncedLyrics.split(/\r?\n/)){const m=[...l.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];if(m.length&&l.replace(/\[[^\]]*\]|<[^>]*>/g,'').trim())for(const n of m)last=Math.max(last,+n[1]*60+ +n[2])}
    if(last>=0&&last<=t.dur+5)return x;return{...x,syncedLyrics:null,plainLyrics:x.plainLyrics||x.syncedLyrics.replace(/\[\d+:[^\]]*\]|<\d+:[^>]*>/g,'').trim(),misfit:true}};
  const off=x=>{const v=t.want&&ver(x);return !!v&&v!==t.want},gap=x=>Math.abs((x.duration||0)-t.dur);
  /* many songs with words are also listed as instrumental, so that comes last, after even the wrong version's words */
  const rank=x=>(sung(x)?off(x)?10:0:20)+(x.syncedLyrics?0:1)+gap(x)/100;
  const pick=(L,tol,also,ok)=>{L=(L||[]).map(tidy).filter(x=>has(x)&&gap(x)<=tol&&(!ok||ok(x)));if(has(also))L.push(also);return L.sort((a,b)=>rank(a)-rank(b))[0]||null};
  /* a loose search can bring back another song: the title and one of the artists have to match */
  const same=x=>{const a=squash(bare(t.name)||t.name),b=squash(bare(x.trackName||'')||x.trackName);if(!a||!b||!(a.includes(b)||b.includes(a)))return false;
    const X=words(x.artistName),sx=squash(x.artistName);return(t.who||t.artist).split(',').some(n=>{const w=words(n);return w.length>0&&(w.every(q=>X.includes(q))||squash(n)===sx)})};
  let j=null,answered=0;const go=async(q,path)=>{const r=await ask(q,path);if(r!==undefined)answered++;return r};
  const quiet=/\binstrumental\b/i.test(t.title);
  const done=()=>has(j)&&(sung(j)?!off(j)&&!j.misfit:quiet);
  j=tidy(await go({track_name:t.name,artist_name:t.artist,album_name:t.album||'',duration:Math.round(t.dur)},'get'))||null;
  if(!done())j=pick(await go({track_name:t.name,artist_name:t.artist},'search'),4,j);
  /* still only "instrumental": ask once more without the bracketed part of the title */
  const b=bare(t.name);if(has(j)&&!sung(j)&&!quiet&&b&&b!==t.name)j=pick(await go({track_name:b,artist_name:t.artist},'search'),4,j,same);
  /* last try: a free-text search, a little looser on length (radio edits, intros) */
  if(!has(j))j=pick(await go({q:t.name+' '+t.artist},'search'),7,null,same);
  return{j:has(j)?j:null,answered};
}
