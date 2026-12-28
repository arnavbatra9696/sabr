/* SABR's changes to analog's 3D deck, applied as it is built (build.js) and previewed (live.js). site/ stays untouched.
   The anti-skate dial is locked at 0: its rendered frames show two dark blobs at every other setting, and it changes nothing you hear.
   Untagged, it is no longer a control: no pointer, drag or scroll. page.js holds its value at 0 and locks the flat deck's dial */
module.exports=function(s){
  const cut=(a,b)=>{if(s.split(a).length!==2)throw new Error('deck.js: not found once: '+a);s=s.replace(a,()=>b)};
  cut("tag(asG,'as');shadowy(asG);",'shadowy(asG);');
  return s};
