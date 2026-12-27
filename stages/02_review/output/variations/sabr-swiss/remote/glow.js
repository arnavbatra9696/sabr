/* the light behind the record in karaoke: SABR's own (site/index.html, palFrom and the "glow" shader), so change both together.
   palFrom reads the cover's colours and is copied word for word. The shader is SABR's orb view with nothing playing to it: the
   phone can't hear the music, so the light breathes slowly, as SABR's does without beat sync. highp, because phones round mediump
   hard enough to break the smoke up. Drawn at two fifths size and 30 times a second, and only while karaoke or the screensaver is open */
(function(){
function palFrom(img,dark){
  const N=48,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,N,N);
  const d=x.getImageData(0,0,N,N).data;
  const lin=v=>(v/=255)<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4),gam=v=>v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055;
  const toLab=(r,g,b)=>{r=lin(r);g=lin(g);b=lin(b);
    const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
    return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
  const toRgb=(L,a,b)=>{const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
    return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]};
  const inG=v=>v.every(q=>q>=-.0005&&q<=1.0005);
  /* OKLCH to sRGB, holding lightness and hue and giving up chroma until it fits */
  const lch=(L,C,h)=>{let lo=0,hi=C,rgb=toRgb(L,C*Math.cos(h),C*Math.sin(h));if(inG(rgb))return rgb.map(v=>Math.min(1,Math.max(0,gam(v))));
    for(let i=0;i<14;i++){const mid=(lo+hi)/2,t=toRgb(L,mid*Math.cos(h),mid*Math.sin(h));if(inG(t)){lo=mid;rgb=t}else hi=mid}
    rgb=toRgb(L,lo*Math.cos(h),lo*Math.sin(h));return rgb.map(v=>Math.min(1,Math.max(0,gam(v))))};
  const P=[],W=[];
  for(let i=0;i<d.length;i+=4){if(d[i+3]<128)continue;const p=toLab(d[i],d[i+1],d[i+2]),C=Math.hypot(p[1],p[2]),h=(Math.atan2(p[2],p[1])*180/Math.PI+360)%360;
    let w=1;if(h>40&&h<80&&C>.03&&C<.13&&p[0]>.5&&p[0]<.88)w*=.33;if(p[0]<.18)w*=.4;if(p[0]>.95&&C<.03)w*=.5;P.push(p);W.push(w)}
  const n=P.length;if(!n)return null;
  /* k-means++: the first centre is the pixel nearest the weighted mean, the rest the farthest-weighted, so the result is stable */
  const K=Math.min(8,n),dist=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;
  let mu=[0,0,0],tw=0;for(let i=0;i<n;i++){for(let j=0;j<3;j++)mu[j]+=P[i][j]*W[i];tw+=W[i]}mu=mu.map(v=>v/tw);
  const cen=[];{let bi=0,bd=1e9;for(let i=0;i<n;i++){const q=dist(P[i],mu);if(q<bd){bd=q;bi=i}}cen.push(P[bi].slice())}
  const D=new Float64Array(n).fill(1e9);
  while(cen.length<K){let bi=0,bs=-1;for(let i=0;i<n;i++){D[i]=Math.min(D[i],dist(P[i],cen[cen.length-1]));const s=D[i]*W[i];if(s>bs){bs=s;bi=i}}if(bs<=1e-7)break;cen.push(P[bi].slice())}
  const A=new Int8Array(n);
  for(let it=0;it<10;it++){const S=cen.map(()=>[0,0,0,0]);
    for(let i=0;i<n;i++){let bk=0,bd=1e9;for(let k=0;k<cen.length;k++){const q=dist(P[i],cen[k]);if(q<bd){bd=q;bk=k}}A[i]=bk;const s=S[bk];s[0]+=P[i][0]*W[i];s[1]+=P[i][1]*W[i];s[2]+=P[i][2]*W[i];s[3]+=W[i]}
    S.forEach((s,k)=>{if(s[3])cen[k]=[s[0]/s[3],s[1]/s[3],s[2]/s[3]]})}
  const cnt=new Float64Array(cen.length);for(let i=0;i<n;i++)cnt[A[i]]+=W[i];
  const cl=cen.map((p,k)=>{const C=Math.hypot(p[1],p[2]);return{L:p[0],C,h:Math.atan2(p[2],p[1]),deg:(Math.atan2(p[2],p[1])*180/Math.PI+360)%360,prop:cnt[k]/tw}});
  /* Material's Score: a hue family's share of the cover (neighbours within 20 degrees) and chroma above a target */
  const hd=(a,b)=>{const q=Math.abs(a-b)%360;return q>180?360-q:q};
  const col=cl.filter(k=>k.C>=.035&&k.prop>=.01);
  col.forEach(k=>{const fam=cl.reduce((s,o)=>s+(o.C>=.02&&hd(o.deg,k.deg)<=15?o.prop:0),0),cc=k.C*320;k.score=fam*70+(cc-48)*(cc<48?.1:.3)});
  col.sort((a,b)=>b.score-a.score);
  /* Material's separation: try for four hues 90 degrees apart, then relax the gap down to 15 until four fit */
  /* a family is shown by its most vivid well-populated member (chroma x the square root of its share), so the dull middle of
     a blue family can't stand in for the cover's bright blue */
  const rp=k=>col.filter(o=>hd(o.deg,k.deg)<=15).reduce((b,o)=>o.C*Math.sqrt(o.prop)>b.C*Math.sqrt(b.prop)?o:b,k);
  let pick=[];for(let sep=90;sep>=15;sep-=15){pick=[];for(const k0 of col){if(pick.length>=4)break;const k=rp(k0);if(!pick.includes(k)&&pick.every(p=>hd(p.deg,k.deg)>=sep))pick.push(k)}if(pick.length>=4)break}
  /* a secondary hue has to earn its place: at least a fifth of the lead colour's score share, so a stray pixel cluster can't paint an orb */
  const sel=pick.filter((k,i)=>!i||k.prop>=.04||k.C>.12);
  const bg=dark?[11,10,9]:[238,232,220];
  const lum=v=>{const t=v.map(q=>lin(q*255));return .2126*t[0]+.7152*t[1]+.0722*t[2]},lb=lum(bg.map(v=>v/255)),cr=v=>{const a=lum(v);return(Math.max(a,lb)+.05)/(Math.min(a,lb)+.05)};
  const css=v=>'rgb('+v.map(q=>Math.round(q*255)).join(',')+')';
  if(!sel.length){   /* black and white: warm white light, and a warm white (or on the light page, graphite) accent */
    const w=[lch(.93,.018,1.2),lch(.86,.022,1.1),lch(.9,.012,1.4),lch(.82,.02,1.0)];
    return{accent:dark?'#efebe4':'#57514a',glow:w.map(css),glowRGB:w,mono:true}}
  /* near grey (the lead is barely coloured): tinted white light in its hue, not a forced vivid colour. A small loud logo on
     a grey sleeve keeps its colour on two orbs, with tinted white on the other two */
  const lead=sel[0],tint=lead.C<.045,chroma=cl.reduce((s,o)=>s+(o.C>=.035?o.prop:0),0),logo=!tint&&chroma<.06&&sel.length===1;
  /* the accent: the lead colour, richer, then moved in lightness until it reads at 4.5:1 on this page */
  const a=sel[0],aC=tint?Math.max(.05,a.C):Math.min(.19,Math.max(.09,a.C*1.15));let aL=dark?Math.max(.66,Math.min(.82,a.L+.1)):Math.min(.5,Math.max(.36,a.L-.1)),acc=lch(aL,aC,a.h);
  for(let i=0;i<30&&cr(acc)<4.5;i++){aL+=dark?.01:-.01;acc=lch(aL,aC,a.h)}
  /* the glow: each colour made into light. Lightness held in a band (dark colours go muddy as light, pale ones go grey),
     chroma lifted a little, then gamut-mapped; with fewer than four hues the orbs take near variants of the ones found */
  const lit=k=>tint?[.86,Math.min(.06,Math.max(.04,k.C)),k.h]:[Math.min(.78,Math.max(.68,k.L+.08)),Math.min(.22,Math.max(.12,k.C*1.1)),k.h];
  const base=sel.map(lit),G=[];
  /* the fill for missing hues: analogous neighbours 25 degrees either side (they mix cleanly as light; opposites go grey) */
  const VAR=[[0,0,0],[.03,-.01,.44],[-.03,0,-.44],[.05,-.02,.22]];
  for(let i=0;i<4;i++){const b=base[i%base.length],v=base.length>=4?[0,0,0]:VAR[Math.floor(i/base.length)%VAR.length];
    G.push(logo&&i%2?lch(.88,.03,b[2]):lch(b[0]+v[0],Math.max(tint?.03:.04,b[1]+v[1]),b[2]+v[2]))}
  /* with two hues they alternate, so each side of the deck carries both */
  return{accent:css(acc),glow:G.map(css),glowRGB:G,tint,logo,lead:{L:+a.L.toFixed(2),C:+a.C.toFixed(3),deg:Math.round(a.deg)},n:sel.length}
}
var cv=document.getElementById('glow'),calm=matchMedia('(prefers-reduced-motion:reduce)'),gl=null,U={},on=false,src='',play=function(){return true},raf=0,last=0,E=.4,ST=20,to=null,now4=null;
var VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
var FS=`precision highp float;
uniform vec2 R;uniform float T,E,ST,CA;uniform vec3 O[4];uniform vec3 OC[4];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){v+=a*vn(p);p=m*p;a*=.5;}return v/.9375;}
float F(vec2 q){float s=0.;for(int i=0;i<4;i++){vec2 d=q-O[i].xy;float r=O[i].z;s+=exp(-dot(d,d)/(r*r)*1.6);}return s;}
float dust(vec2 q,float sc,vec2 drift,vec2 flow,float rad,float dens){
  vec2 pp=q*sc+drift+flow*sc*.12,id=floor(pp),f=fract(pp)-.5;float r=h(id);if(r>dens)return 0.;
  vec2 o=(vec2(h(id+1.7),h(id+9.3))-.5)*.6;float d=length(f-o);
  return (1.-smoothstep(0.,rad,d))*(.55+.45*sin(ST*2.2+r*40.));}
void main(){
  vec2 q=(gl_FragCoord.xy/R-.5)*2.;
  vec2 w1=vec2(fbm(q*1.1+vec2(0.,ST*.5)),fbm(q*1.1+vec2(5.2,1.3)-vec2(ST*.4,0.)));
  vec2 w2=vec2(fbm(q*1.4+1.8*w1+vec2(1.7,9.2)+ST*.3),fbm(q*1.4+1.8*w1+vec2(8.3,2.8)-ST*.25));
  float sm=fbm(q*1.6+2.2*w2-vec2(0.,ST*.2));
  vec2 qw=q+(w2-.5)*.12,ca=q*CA;
  float sG=F(qw),sR=F(qw+ca),sB=F(qw-ca);
  vec3 cs=vec3(0.);float sc=0.,wb=0.;
  for(int i=0;i<4;i++){vec2 d=qw-O[i].xy;float r=O[i].z,g=exp(-dot(d,d)/(r*r)*1.6);cs+=OC[i]*g;sc+=g;float rb=r*1.9;wb+=exp(-dot(d,d)/(rb*rb)*1.6);}
  vec3 A=cs/max(sc,1e-5);
  float vig=1.-smoothstep(.4,1.,length(q));
  vec3 I3=clamp((1.-exp(-vec3(sR,sG,sB)*1.1*(.55+.9*sm)))*vig*(.8+.15*E),0.,1.);float I=I3.g;
  float lA=dot(A,vec3(.2126,.7152,.0722));vec3 As=clamp(mix(vec3(lA),A,1.7),0.,1.);
  vec3 L=mix(A,vec3(1.),.3),D=As*.3;
  vec3 col=mix(D,As,smoothstep(0.,.5,I));col=mix(col,L,smoothstep(.82,1.,I)*.6);
  vec3 o=col*I3+L*(1.-exp(-wb*.45))*.049*vig;
  o+=L*dust(q,22.,vec2(ST*.07,-ST*.16),w1-.5,.09,.28)*smoothstep(.08,.6,I)*.12;
  o+=(h(gl_FragCoord.xy+fract(T*7.)*61.)-.5)*(3./255.)*min(1.,vig*8.); /* finer than SABR: on a light page the steps in the fade showed as rings */
  o=max(o,0.);gl_FragColor=vec4(o,min(1.,max(o.r,max(o.g,o.b))));
}`;
function build(){try{
  gl=cv.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});if(!gl)return;
  var sh=function(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x},p=gl.createProgram(),f=sh(gl.FRAGMENT_SHADER,FS);
  gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,f);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getShaderInfoLog(f)||'link');gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  ['R','T','E','ST','CA','O','OC'].forEach(function(k){U[k]=gl.getUniformLocation(p,k)});
  gl.uniform3fv(U.O,[-.2,.12,.46,.22,.08,.44,-.1,-.2,.4,.14,-.2,.36])}catch(e){console.warn('glow',e);gl=null}}
/* it sits behind the record, wherever this screen puts it */
function place(){var r=document.getElementById('sav' in document.body.dataset?'sArt':'art').getBoundingClientRect(),w=r.width*1.9;if(!w)return;cv.style.width=cv.style.height=w+'px';cv.style.left=r.left+r.width/2-w/2+'px';cv.style.top=r.top+r.height/2-w/2+'px';
  var n=Math.max(8,Math.round(w*.42));if(cv.width!==n)cv.width=cv.height=n}
function draw(t){var c=now4,mx=Math.max(c[0],c[1],c[2]),mn=Math.min(c[0],c[1],c[2]),wh=mx>.5?Math.max(0,(mn/mx-.6)/.4):0;
  gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(U.R,cv.width,cv.height);gl.uniform1f(U.T,calm.matches?0:t/1000%1000);gl.uniform1f(U.E,E);gl.uniform1f(U.ST,ST%600);gl.uniform1f(U.CA,calm.matches?0:.006*(1+.5*wh));gl.uniform3fv(U.OC,now4);gl.drawArrays(gl.TRIANGLES,0,3)}
function frame(t){raf=0;if(!on)return;raf=requestAnimationFrame(frame);var d=t-last;if(d<30||document.hidden||!gl||gl.isContextLost()||!to)return;last=t;d=Math.min(.1,d/1000);
  var p=play(),k=calm.matches?1:1-Math.exp(-d/.8);if(!now4)now4=to.slice();for(var i=0;i<12;i++)now4[i]+=(to[i]-now4[i])*k;
  if(!calm.matches){var e=p?.3+.25*(.5+.5*Math.sin(t/1000*Math.PI*2/9)):0;E+=(e-E)*(1-Math.exp(-d/(e>E?.25:.9)));ST+=d*(p?1:.33)*(.035+.03*E)}
  place();draw(t)}
function colours(u){var lt=document.documentElement.dataset.mode==='light',k=u+(lt?' light':'');if(k===src)return;src=k;if(!u)return;var i=new Image();i.crossOrigin='anonymous';
  i.onload=function(){if(k!==src)return;try{var p=palFrom(i,!lt);if(!p)return;to=[];for(var j=0;j<4;j++)to=to.concat(p.glowRGB[j%p.glowRGB.length]);
    if(!gl)cv.style.background='radial-gradient(closest-side,'+p.glow[0]+',transparent)'}catch(e){console.warn('glow',e)}};
  i.onerror=function(){if(k===src)src=''};i.src=u}
cv.addEventListener('webglcontextlost',function(e){e.preventDefault()});cv.addEventListener('webglcontextrestored',build);
window.glow={set:function(v,cover,playing){play=playing;if(v)colours(cover);if(v===on)return;on=v;if(v){if(!gl)build();place();last=0;if(!raf)raf=requestAnimationFrame(frame)}}};
})();
