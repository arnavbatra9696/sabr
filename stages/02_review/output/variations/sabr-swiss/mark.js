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
 /* thickness: the shape swept straight down, each wall shaded by how much it faces the front. Same light as the buttons */
 var DEEP=window.sabrDepth=13;
 function flat(d){var C=[],c,x=0,y=0,t=d.match(/[MHVLAZ]|-?[\d.]+/g),i=0,n=function(){return +t[i++]};
  while(i<t.length){var k=t[i++];if(k==='M'){x=n();y=n();c=[[x,y]];C.push(c)}else if(k==='H'){x=n();c.push([x,y])}else if(k==='V'){y=n();c.push([x,y])}else if(k==='L'){x=n();y=n();c.push([x,y])}
   else if(k==='A'){var r=n();n();n();var big=n(),sw=n(),X=n(),Y=n(),dx=(X-x)/2,dy=(Y-y)/2,q=Math.hypot(dx,dy),h=Math.sqrt(Math.max(0,r*r-q*q))*(big===sw?-1:1),cx=x+dx+h*-dy/q,cy=y+dy+h*dx/q;
    var a=Math.atan2(y-cy,x-cx),b=Math.atan2(Y-cy,X-cx),e=b-a;if(sw&&e<=1e-9)e+=2*Math.PI;if(!sw&&e>=-1e-9)e-=2*Math.PI;var N=Math.ceil(Math.abs(e)/.09);for(var j=1;j<=N;j++)c.push(j===N?[X,Y]:[cx+r*Math.cos(a+e*j/N),cy+r*Math.sin(a+e*j/N)]);x=X;y=Y}}return C}
 function inside(C,x,y){var o=false;C.forEach(function(c){for(var i=0,j=c.length-1;i<c.length;j=i++){var a=c[i],b=c[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])o=!o}});return o}
 var walls=window.sabrWalls=function(d,D){D=D||DEEP;var C=flat(d),B={};C.forEach(function(c){c.forEach(function(a,i){var b=c[(i+1)%c.length],w=Math.abs(b[0]-a[0]),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<.01||inside(C,(a[0]+b[0])/2,(a[1]+b[1])/2+.05))return;
   var s=Math.round(w/l*10)*10,f=function(v){return +v.toFixed(2)};B[s]=(B[s]||'')+'M'+f(a[0])+' '+f(a[1])+'L'+f(b[0])+' '+f(b[1])+'V'+f(b[1]+D)+'L'+f(a[0])+' '+f(a[1]+D)+'Z'})});
  return Object.keys(B).map(function(s){return '<path d="'+B[s]+'" style="fill:color-mix(in srgb,var(--w1,#a5a49f) '+s+'%,var(--w0,#55544f));stroke:color-mix(in srgb,var(--w1,#a5a49f) '+s+'%,var(--w0,#55544f));stroke-width:.35"/>'}).join('')};
 var solid=window.sabrSolid=function(d,D){return walls(d,D)+'<path fill="currentColor" fill-rule="evenodd" d="'+d+'"/>'};
 function p(k,i){return '<g transform="translate('+i*105+')"><g class="l">'+solid(k==='m'?M:L[k])+'</g></g>'}
 window.sabrDraw=function(root){root.querySelectorAll('[data-sabr=word],[data-sabr=mark]').forEach(function(e){var w=e.dataset.sabr==='word';
  e.innerHTML='<svg viewBox="'+(w?'0 0 415 ':'0 0 100 ')+(100+DEEP)+'" role="img" aria-label="SABR">'+(w?'sabr':'m').split('').map(p).join('')+'</svg>'});
  Object.keys(G).forEach(function(k){root.querySelectorAll('[data-sabr='+k+']').forEach(function(e){e.innerHTML='<svg viewBox="0 0 100 '+(100+DEEP)+'" aria-hidden="true">'+solid(G[k])+'</svg>'})})};
 window.sabrDraw(document);
})();
