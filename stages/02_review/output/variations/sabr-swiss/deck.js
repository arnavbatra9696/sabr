/* SABR's changes to analog's 3D deck, applied as it is built (build.js) and previewed (live.js). site/ stays untouched.
   The anti-skate dial is locked at 0: its rendered frames show two dark blobs at every other setting, and it changes nothing you hear.
   Untagged, it is no longer a control: no pointer, drag or scroll. page.js holds its value at 0 and locks the flat deck's dial */
module.exports=function(s){
  const cut=(a,b)=>{if(s.split(a).length!==2)throw new Error('deck.js: not found once: '+a);s=s.replace(a,()=>b)};
  cut("tag(asG,'as');shadowy(asG);",'shadowy(asG);');
  /* the title printed round the label: Hindi in Tiro Devanagari, Punjabi in Tiro Gurmukhi. Their letters join into syllables, so they are placed a syllable at a time */
  cut("x.font=`500 ${Math.round(11*k)}px \"Space Grotesk\",Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';\n  const rr=","x.font=`500 ${Math.round(11*k)}px \"Space Grotesk\",\"Tiro Devanagari Hindi\",\"Tiro Gurmukhi\",Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';\n  const ind=/[\\u0900-\\u0a7f]/.test(txt);if(ind&&!drawLabel[txt]){drawLabel[txt]=1;Promise.all(['16px \"Tiro Devanagari Hindi\"','16px \"Tiro Gurmukhi\"'].map(f=>document.fonts.load(f,txt))).then(relabel,()=>{})}\n  const rr=");
  cut("chars=[...txt],sp=","chars=ind&&Intl.Segmenter?[...new Intl.Segmenter('hi').segment(txt)].map(g=>g.segment):[...txt],sp=");
  return s};
