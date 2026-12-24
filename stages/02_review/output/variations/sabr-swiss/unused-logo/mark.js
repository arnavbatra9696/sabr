/* SABR logo. The word already holds side a and side b: two records with spindle holes, back to back.
   Units: x-height 80, stroke 20, ascender 40. <i data-sabr="word|mark"></i> */
(function(){
 var L=window.sabrPaths={
  s:'M62 40H25A25 25 0 0 0 25 90H41A5 5 0 0 1 41 100H0V120H41A25 25 0 0 0 41 70H25A5 5 0 0 1 25 60H62Z',
  a:'M113 40A40 40 0 1 0 113 120H153V40ZM113 71A9 9 0 1 1 113 89A9 9 0 1 1 113 71Z',
  b:'M159 0H179V40H199A40 40 0 1 1 199 120H159ZM199 71A9 9 0 1 0 199 89A9 9 0 1 0 199 71Z',
  r:'M249 40H299V60H289A20 20 0 0 0 269 80V120H249Z'};
 /* house rule icons at rest; motion.js replaces them with moving ones */
 var G={order:'M0 0H21.25V100H0ZM26.25 0H47.5V100H26.25ZM52.5 0H73.75V100H52.5ZM78.75 0H100V100H78.75Z',hold:'M0 0H100V100H0ZM0 47.5V52.5H50V47.5Z',
  flip:'M47.5 .06A50 50 0 0 0 47.5 99.94ZM52.5 .06A50 50 0 0 1 52.5 99.94V94.9A45 45 0 0 0 52.5 5.1Z',run:'M50 0A50 50 0 1 1 50 100A50 50 0 1 1 50 0ZM50 22A28 28 0 1 0 50 78A28 28 0 1 0 50 22ZM50 38A12 12 0 1 1 50 62A12 12 0 1 1 50 38Z'};
 function p(k){return '<path fill="currentColor" fill-rule="evenodd" d="'+L[k]+'"/>'}
 window.sabrDraw=function(root){root.querySelectorAll('[data-sabr=word],[data-sabr=mark]').forEach(function(e){var w=e.dataset.sabr==='word';
  e.innerHTML='<svg viewBox="'+(w?'0 0 299 120':'73 0 166 120')+'" role="img" aria-label="SABR">'+(w?'sabr':'ab').split('').map(p).join('')+'</svg>'});
  Object.keys(G).forEach(function(k){root.querySelectorAll('[data-sabr='+k+']').forEach(function(e){e.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+G[k]+'"/></svg>'})})};
 window.sabrDraw(document);
})();
