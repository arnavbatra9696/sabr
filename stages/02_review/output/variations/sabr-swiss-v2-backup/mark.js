/* SABR logo: four block letters, each a square, circle or triangle on a 100-unit grid, opened by one 5-unit slit.
   <i data-sabr="word|mark"></i> */
(function(){
 var L=window.sabrPaths={
  s:'M25 0H100V22.5H46V27.5H100V50H25A25 25 0 0 1 25 0ZM0 50H75A25 25 0 0 1 75 100H0V77.5H54V72.5H0Z',
  a:'M50 0L100 100H52.5V58H47.5V100H0Z',
  b:'M0 0H75A25 25 0 0 1 75 50A25 25 0 0 1 75 100H0ZM26 22.5V27.5H72V22.5ZM26 72.5V77.5H72V72.5Z',
  r:'M0 0H75A25 25 0 0 1 75 50H50A50 50 0 0 1 100 100H52.5V62H47.5V100H0ZM26 22.5V27.5H72V22.5Z'},M='M47.5 .06A50 50 0 1 0 52.5 .06V50H47.5Z';
 /* house rule icons at rest; motion.js replaces them with moving ones */
 var G={order:'M0 0H21.25V100H0ZM26.25 0H47.5V100H26.25ZM52.5 0H73.75V100H52.5ZM78.75 0H100V100H78.75Z',hold:'M0 0H100V100H0ZM0 47.5V52.5H50V47.5Z',
  flip:'M47.5 .06A50 50 0 0 0 47.5 99.94ZM52.5 .06A50 50 0 0 1 52.5 99.94V94.9A45 45 0 0 0 52.5 5.1Z',run:'M50 0A50 50 0 1 1 50 100A50 50 0 1 1 50 0ZM50 22A28 28 0 1 0 50 78A28 28 0 1 0 50 22ZM50 38A12 12 0 1 1 50 62A12 12 0 1 1 50 38Z'};
 function p(k,i){return '<g transform="translate('+i*105+')"><path fill="currentColor" fill-rule="evenodd" d="'+(k==='m'?M:L[k])+'"/></g>'}
 window.sabrDraw=function(root){root.querySelectorAll('[data-sabr=word],[data-sabr=mark]').forEach(function(e){var w=e.dataset.sabr==='word';
  e.innerHTML='<svg viewBox="'+(w?'0 0 415 100':'0 0 100 100')+'" role="img" aria-label="SABR">'+(w?'sabr':'m').split('').map(p).join('')+'</svg>'});
  Object.keys(G).forEach(function(k){root.querySelectorAll('[data-sabr='+k+']').forEach(function(e){e.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+G[k]+'"/></svg>'})})};
 window.sabrDraw(document);
})();
