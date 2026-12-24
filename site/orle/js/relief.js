/* ÖRLE relief viewer: turns a character render + depth map into a lit, rotatable 3D surface */
(function(){
var VS='attribute vec2 p;uniform sampler2D D;uniform mat4 M;uniform vec4 B;uniform float amp;varying vec2 u;varying float vz;void main(){u=p;float d=texture2D(D,p).r;vec4 q=M*vec4(B.x+(p.x-.5)*B.z,B.y+(.5-p.y)*B.w,(d-.45)*amp,1.);vz=d;gl_Position=q;}';
var FS='precision mediump float;uniform sampler2D C,D;uniform vec2 px;uniform float mode,fade,amp;uniform vec3 L;varying vec2 u;varying float vz;void main(){vec4 c=texture2D(C,u);if(c.a<.04)discard;float l=texture2D(D,u-vec2(px.x,0.)).r,r=texture2D(D,u+vec2(px.x,0.)).r,t=texture2D(D,u-vec2(0.,px.y)).r,b=texture2D(D,u+vec2(0.,px.y)).r;vec3 n=normalize(vec3((l-r)*7.,(b-t)*7.,1.));float k=max(dot(n,normalize(L)),0.);float rim=pow(1.-n.z,1.6);vec3 rgb=c.rgb/max(c.a,.001);vec3 o;if(mode<.5){o=rgb*(.84+.24*k)+vec3(1.,.86,.55)*rim*.16;}else if(mode<1.5){float lum=dot(rgb,vec3(.3,.59,.11));o=vec3(.93,.87,.79)*(.34+.74*k)*(.72+.34*lum)+vec3(.55,.9,.88)*rim*.35;}else if(mode<2.5){o=mix(vec3(.2,.78,.72),vec3(1.,.93,.7),smoothstep(.35,.95,vz));}else{o=vec3(.07,.2,.26)*(.75+.6*k);}o=clamp(o,0.,1.);float a=c.a*fade;gl_FragColor=vec4(o*a,a);}';
function sh(g,t,s){var o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o;}
function tex(g,u,cb){var im=new Image();im.crossOrigin='anonymous';im.onload=function(){try{var t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);cb(t,im);}catch(e){cb(null);}};im.onerror=function(){cb(null);};im.src=u;}
/* o:{views:[{c,d,yaw,flip,x,y,h}],mode,amp,range,onYaw,onFail,auto,single} */
function mount(cv,o){
 var g=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true});if(!g){o.onFail&&o.onFail();return null;}
 var P=g.createProgram();g.attachShader(P,sh(g,g.VERTEX_SHADER,VS));g.attachShader(P,sh(g,g.FRAGMENT_SHADER,FS));g.linkProgram(P);
 if(!g.getProgramParameter(P,g.LINK_STATUS)){o.onFail&&o.onFail();return null;}
 g.useProgram(P);var U={};['C','D','M','B','amp','px','mode','fade','L'].forEach(function(n){U[n]=g.getUniformLocation(P,n);});
 var N=180,v=[],ix=[],ln=[];for(var j=0;j<=N;j++)for(var i=0;i<=N;i++)v.push(i/N,j/N);
 for(j=0;j<N;j++)for(i=0;i<N;i++){var a=j*(N+1)+i;ix.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1);if(j%3===0)ln.push(a,a+1);if(i%3===0)ln.push(a,a+N+1);}
 var b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'p');g.linkProgram(P);g.useProgram(P);['C','D','M','B','amp','px','mode','fade','L'].forEach(function(n){U[n]=g.getUniformLocation(P,n);});g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
 var I=g.createBuffer(),W=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,I);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,W);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(ln),g.STATIC_DRAW);
 var R3=window.OrleModel&&OrleModel.Renderer(g),K='';
 var S={yaw:0,pitch:0,vy:0,mode:o.mode||0,drag:null,dead:false,raf:0,idle:1,target:null,t0:performance.now()},V=o.views,ok=0;
 var mq=window.matchMedia('(prefers-reduced-motion: reduce)');
 function load(list){V=list;ok=0;K=R3?OrleModel.key(V[0].c):'';if(K){S.yaw=30;var k0=K;R3.load(K).then(ask,function(){if(K===k0){K='';S.yaw=0;ask();}});}V.forEach(function(w){if(w.tc&&w.td){ok++;return;}tex(g,w.c,function(t,im){if(!t){o.onFail&&o.onFail();return;}w.tc=t;w.ar=im.width/im.height;if(w.td)ok++;ask();});tex(g,w.d,function(t,im){if(!t){o.onFail&&o.onFail();return;}w.td=t;w.dw=im.width;w.dh=im.height;if(w.tc)ok++;ask();});});ask();}
 function df(a,b){return ((a-b)%360+540)%360-180;}
 function draw(w,rel,fade,now){if(!w.tc||!w.td||fade<=0.01)return;var A=cv.width/cv.height,y=rel*Math.PI/180,p=S.pitch*Math.PI/180;var cy=Math.cos(y),sy=Math.sin(y),cp=Math.cos(p),sp=Math.sin(p),f=1/Math.tan(.24),z=4.35,br=mq.matches?0:Math.sin(now/900)*.006;
  /* column-major: proj * T * Rx * Ry */
  var r=[cy,sp*sy,-cp*sy, 0,cp,sp, sy,-sp*cy,cp*cy],n=1,fr=20,m=new Float32Array(16);
  for(var c=0;c<3;c++){m[c*4]=f/A*r[c*3];m[c*4+1]=f*r[c*3+1]*(1+br);m[c*4+2]=-(fr+n)/(fr-n)*r[c*3+2];m[c*4+3]=-r[c*3+2];}
  m[14]=(fr+n)/(fr-n)*z-2*fr*n/(fr-n);m[15]=z;
  var H=(w.h||1)*1.78,Wd=H*w.ar*(w.flip?-1:1);g.uniformMatrix4fv(U.M,false,m);g.uniform4f(U.B,(w.x||0),(w.y||0),Wd,H);g.uniform1f(U.amp,(o.amp||.5));g.uniform2f(U.px,3/w.dw*(w.flip?1:1),3/w.dh);g.uniform1f(U.mode,S.mode);g.uniform1f(U.fade,fade);var lx=.45-S.yaw*0+Math.sin(y)*-.6;g.uniform3f(U.L,w.flip?-lx:lx,.55,.8);
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,w.tc);g.uniform1i(U.C,0);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,w.td);g.uniform1i(U.D,1);
  g.clear(g.DEPTH_BUFFER_BIT);if(S.mode>1.5){g.uniform1f(U.mode,3);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(2,4);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,I);g.drawElements(g.TRIANGLES,ix.length,g.UNSIGNED_SHORT,0);g.disable(g.POLYGON_OFFSET_FILL);g.uniform1f(U.mode,2);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,W);g.drawElements(g.LINES,ln.length,g.UNSIGNED_SHORT,0);}else{g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,I);g.drawElements(g.TRIANGLES,ix.length,g.UNSIGNED_SHORT,0);}}
 function frame(now){S.raf=0;if(S.dead)return;var rect=cv.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),w=Math.round((cv.clientWidth||600)*dpr),h=Math.round((cv.clientHeight||600)*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  var move=!mq.matches;
  if(S.target!==null){var e=df(S.target,S.yaw);S.yaw+=mq.matches?e:e*.12;if(Math.abs(e)<.3){S.yaw=S.target;S.target=null;}}else if(!S.drag){S.yaw+=S.vy;S.vy*=.93;S.pitch*=.94;}
  var sway=(move&&!S.drag&&S.idle)?Math.sin((now-S.t0)/1500)*9:0;
  g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  if(K&&R3.ready(K)){R3.draw(K,S.yaw+sway,S.pitch,move?(now-S.t0)/1000:0,.9,.07);g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,b);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);}
  else if(ok>=1){if(o.single||V.length===1){var y=K?0:Math.max(-14,Math.min(14,df(S.yaw,0)));draw(V[0],y+sway*.5,1,now);}
   else{var s=V.map(function(q){return{q:q,d:df(S.yaw,q.yaw)};}).sort(function(a,b){return Math.abs(a.d)-Math.abs(b.d);}),A0=s[0],B0=s[1],gap=Math.abs(B0.d)-Math.abs(A0.d),k=Math.min(1,gap/5);
    var lim=function(d,span){return Math.max(-34,Math.min(34,d*.62));};
    if(k<1){draw(B0.q,lim(B0.d)+sway*.7,(1-k)*.5*2*.5+ (1-k)*.5,now);draw(A0.q,lim(A0.d)+sway*.7,.5+k*.5,now);}else draw(A0.q,lim(A0.d)+sway*.7,1,now);}}
  o.onYaw&&o.onYaw(((Math.round(S.yaw)%360)+360)%360);
  if(move||S.drag||S.target!==null||Math.abs(S.vy)>.02)ask();}
 function ask(){if(!S.raf&&!S.dead)S.raf=requestAnimationFrame(frame);}
 function dn(e){S.drag={x:e.clientX,y:e.clientY};S.target=null;S.vy=0;try{cv.setPointerCapture(e.pointerId);}catch(_){}ask();}
 function mv(e){if(!S.drag)return;var dx=e.clientX-S.drag.x,dy=e.clientY-S.drag.y;S.drag.x=e.clientX;S.drag.y=e.clientY;S.yaw+=dx*.55;S.vy=dx*.35;S.pitch=Math.max(-18,Math.min(18,S.pitch+dy*.25));if(o.single&&!K)S.yaw=Math.max(-14,Math.min(14,S.yaw));ask();}
 function upx(){if(!S.drag)return;S.drag=null;if(K){ask();return;}if(o.single||V.length===1)S.target=0;else{var y=S.yaw+S.vy*6,b=V[0].yaw,m=999;V.forEach(function(q){var d=Math.abs(df(y,q.yaw));if(d<m){m=d;b=q.yaw;}});S.vy=0;S.target=b;}ask();}
 cv.addEventListener('pointerdown',dn);cv.addEventListener('pointermove',mv);cv.addEventListener('pointerup',upx);cv.addEventListener('pointercancel',upx);cv.style.touchAction='pan-y';
 function mqc(){ask();}mq.addEventListener&&mq.addEventListener('change',mqc);
 load(V);
 return{setMode:function(m){S.mode=m;ask();},turn:function(y){S.vy=0;S.target=y;ask();},views:function(l,single){o.single=!!single;S.yaw=0;S.vy=0;S.target=null;load(l);},spin:function(d){S.target=null;S.vy=d;ask();},destroy:function(){S.dead=true;cancelAnimationFrame(S.raf);cv.removeEventListener('pointerdown',dn);cv.removeEventListener('pointermove',mv);cv.removeEventListener('pointerup',upx);cv.removeEventListener('pointercancel',upx);mq.removeEventListener&&mq.removeEventListener('change',mqc);}};
}
window.OrleRelief={mount:mount};
})();
