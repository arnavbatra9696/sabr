/* SABR letterforms and mark. Every shape is a square, a circle or a triangle on a 100-unit grid,
   opened by one 5-unit slit. <i data-sabr="word|mark|S|A|B|R|order|hold|flip|run"></i> */
(function(){
 var L={
  S:'M25 0H100V22.5H46V27.5H100V50H25A25 25 0 0 1 25 0ZM0 50H75A25 25 0 0 1 75 100H0V77.5H54V72.5H0Z M25 49H75V51H25Z',
  A:'M50 0L100 100H52.5V58H47.5V100H0Z',
  B:'M0 0H75A25 25 0 0 1 75 50A25 25 0 0 1 75 100H0ZM26 22.5V27.5H72V22.5ZM26 72.5V77.5H72V72.5Z',
  R:'M0 0H75A25 25 0 0 1 75 50H50A50 50 0 0 1 100 100H52.5V62H47.5V100H0ZM26 22.5V27.5H72V22.5Z'};
 var G={
  mark:'M47.5 .06A50 50 0 1 0 52.5 .06V50H47.5Z',
  order:'M0 0H21.25V100H0ZM26.25 0H47.5V100H26.25ZM52.5 0H73.75V100H52.5ZM78.75 0H100V100H78.75Z',
  hold:'M0 0H100V100H0ZM0 47.5V52.5H50V47.5Z',
  flip:'M47.5 .06A50 50 0 0 0 47.5 99.94ZM52.5 .06A50 50 0 0 1 52.5 99.94V94.9A45 45 0 0 0 52.5 5.1Z',
  run:'M50 0A50 50 0 1 1 50 100A50 50 0 1 1 50 0ZM50 22A28 28 0 1 0 50 78A28 28 0 1 0 50 22ZM50 38A12 12 0 1 1 50 62A12 12 0 1 1 50 38Z'};
 function p(d,x){return '<path fill="currentColor" fill-rule="evenodd" d="'+d+'"'+(x?' transform="translate('+x+')"':'')+'/>'}
 window.sabrDraw=function(root){root.querySelectorAll('[data-sabr]').forEach(function(e){var k=e.dataset.sabr,s='',w=100;
  if(k==='word'){w=415;'SABR'.split('').forEach(function(c,i){s+=c==='S'?p(L.S.split(' M25 49')[0],i*105):p(L[c],i*105)})}
  else s=p(L[k]?(k==='S'?L.S.split(' M25 49')[0]:L[k]):G[k]);
  e.innerHTML='<svg viewBox="0 0 '+w+' 100" role="img" aria-label="'+(k==='word'?'SABR':'')+'">'+s+'</svg>'})};
 window.sabrDraw(document);
})();

/* one album drawn to scale: each block is as wide as its track is long */
window.drawAlbum=function(bars){
 var T=[['No Ordinary Love',440466],['Feel No Pain',309200],['I\u00a0Couldn’t Love You More',228293],['Like a Tattoo',218000],['Kiss of Life',350000],['Cherish the Day',332133],['Pearls',273226],['Bullet Proof Soul',324666],['Mermaid',264360]];
 var tone=['#f5f5f3','#e4e4e1','#d3d2ce','#bdbcb8','#f5f5f3','#e4e4e1','#d3d2ce','#bdbcb8','#a3a29e'];
 bars.innerHTML=T.map(function(t,i){var s=Math.round(t[1]/1e3);return '<li style="flex:'+t[1]+' 1 0;background:'+tone[i]+'"><span class="i">'+(i<4?'A'+(i+1):'B'+(i-3))+'</span><div><b>'+t[0]+'</b><br><span class="d">'+(s/60|0)+':'+('0'+s%60).slice(-2)+'</span></div></li>'}).join('')};
