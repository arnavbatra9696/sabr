/* SABR's marks, from the brand guidelines. The wordmark is flat and one colour, never with depth or steel. It is one drawing, 1350 by 244, kept
   as four letters so they can rise one by one. The flat icon is for small sizes. Only the house rule icons have thickness.
   <i data-sabr="word|icon"></i> */
(function(){
 var WORD=window.sabrWord=[
  'M0 80C0 35.82 35.82 0 80 0L300 0L300 48.5L150 48.5C123.74 48.5 99.48 62.51 86.35 85.25C82.9 91.23 84.94 98.87 90.92 102.33C96.9 105.78 104.55 103.73 108 97.75C116.66 82.74 132.67 73.5 150 73.5L300 73.5L300 164C300 208.18 264.18 244 220 244L0 244L0 195.5L150 195.5C176.26 195.5 200.52 181.49 213.65 158.75C217.1 152.77 215.06 145.13 209.08 141.67C203.1 138.22 195.45 140.27 192 146.25C183.34 161.26 167.33 170.5 150 170.5L0 170.5Z',
  'M320 244L352 0L618 0L650 244L497.5 244L497.5 170.5C497.5 163.6 491.9 158 485 158C478.1 158 472.5 163.6 472.5 170.5L472.5 244ZM405 72C405 65.1 410.6 59.5 417.5 59.5L552.5 59.5C559.4 59.5 565 65.1 565 72C565 78.9 559.4 84.5 552.5 84.5L417.5 84.5C410.6 84.5 405 78.9 405 72Z',
  'M670 0L939 0C972.69 0 1000 27.31 1000 61C1000 94.69 972.69 122 939 122L929 122L939 122C972.69 122 1000 149.31 1000 183C1000 216.69 972.69 244 939 244L670 244ZM734 61C734 54.1 739.6 48.5 746.5 48.5L923.5 48.5C930.4 48.5 936 54.1 936 61C936 67.9 930.4 73.5 923.5 73.5L746.5 73.5C739.6 73.5 734 67.9 734 61ZM734 183C734 176.1 739.6 170.5 746.5 170.5L923.5 170.5C930.4 170.5 936 176.1 936 183C936 189.9 930.4 195.5 923.5 195.5L746.5 195.5C739.6 195.5 734 189.9 734 183Z',
  'M1020 0L1289 0C1322.69 0 1350 27.31 1350 61C1350 94.69 1322.69 122 1289 122L1228 122C1295.38 122 1350 176.62 1350 244L1197.5 244L1197.5 184.5C1197.5 177.6 1191.9 172 1185 172C1178.1 172 1172.5 177.6 1172.5 184.5L1172.5 244L1020 244ZM1084 61C1084 54.1 1089.6 48.5 1096.5 48.5L1273.5 48.5C1280.4 48.5 1286 54.1 1286 61C1286 67.9 1280.4 73.5 1273.5 73.5L1096.5 73.5C1089.6 73.5 1084 67.9 1084 61Z'],
  ICON=window.sabrIcon='M-122 -78C-122 -102.3 -102.3 -122 -78 -122L78 -122C102.3 -122 122 -102.3 122 -78L122 -64.5L0 -64.5C-41.02 -64.5 -71.62 -26.71 -63.09 13.41C-61.66 20.16 -55.02 24.47 -48.26 23.04C-41.51 21.6 -37.2 14.97 -38.64 8.21C-43.86 -16.36 -25.12 -39.5 0 -39.5L122 -39.5L122 78C122 102.3 102.3 122 78 122L-78 122C-102.3 122 -122 102.3 -122 78L-122 64.5L0 64.5C41.02 64.5 71.62 26.71 63.09 -13.41C61.66 -20.16 55.02 -24.47 48.26 -23.04C41.51 -21.6 37.2 -14.97 38.64 -8.21C43.86 16.36 25.12 39.5 0 39.5L-122 39.5ZM14 0C14 7.73 7.73 14 0 14C-7.73 14 -14 7.73 -14 0C-14 -7.73 -7.73 -14 0 -14C7.73 -14 14 -7.73 14 0Z';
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
 function p(d){return '<path class="l" fill="currentColor" fill-rule="evenodd" d="'+d+'"/>'}
 window.sabrDraw=function(root){root.querySelectorAll('[data-sabr=word],[data-sabr=icon]').forEach(function(e){var w=e.dataset.sabr==='word';
  e.innerHTML='<svg viewBox="'+(w?'0 0 1350 244':'-122 -122 244 244')+'" role="img" aria-label="SABR">'+(w?WORD:[ICON]).map(p).join('')+'</svg>'});
  Object.keys(G).forEach(function(k){root.querySelectorAll('[data-sabr='+k+']').forEach(function(e){e.innerHTML='<svg viewBox="0 0 100 '+(100+DEEP)+'" aria-hidden="true">'+solid(G[k])+'</svg>'})})};
 window.sabrDraw(document);
})();
