/* ÖRLE avatar: real-time 3D child, three ages, WebGL2 */
(function(){
var EX=.62,EY=-1.02,EZ=8.00,BZ=.46,G=null,bin=null;
function geo(){if(G)return G;G=window.ORLE_GEO;if(!G)return null;var s=atob(G.b64),n=s.length,b=new Uint8Array(n);for(var i=0;i<n;i++)b[i]=s.charCodeAt(i);bin=b.buffer;G.b64=null;return G;}
var T=[1,1.11,1.26],L=[1,1.34,1.92],AT=[1,1.17,1.42],HS=[1,.93,.79];
function tz(z,a){return z<.9?z:z<3?.9+(z-.9)*L[a]:z<5.9?.9+2.1*L[a]+(z-3)*T[a]:.9+2.1*L[a]+2.9*T[a]+(z-5.9);}
function ss(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);}
var mx=function(a,b,t){return a+(b-a)*t;};
function prof(z,a,g){var sh=[1,1.04,1.19][a]*(g?[.98,.94,.90][a]:1),wa=[1,.94,.90][a]*(g?[1,.93,.88][a]:1),hi=[1,.97,.95][a]*(g?[1,1.02,1.04][a]:1);return z>4.1?mx(wa,sh,ss(4.1,5.2,z)):mx(hi,wa,ss(3.0,4.1,z));}
function wb(p,w,a,g,o){var x=p[0],y=p[1],z=p[2],s=x<0?-1:1,sh=prof(5.3,a,g),zt=tz(z,a),za=z>5.3?tz(z,a):z>3.35?tz(5.3,a)-(5.3-z)*AT[a]:tz(5.3,a)-1.95*AT[a]-(3.35-z);
 var leg=1-ss(2.7,3.15,z),lt=[1,.93,.90][a],xt=mx(x*prof(z,a,g),s*.52+(x-s*.52)*lt+s*[0,.0,.02][a],leg),xa=x+s*(sh-1)*1.0;var ys=[1,.96,.93][a];
 o[0]=mx(xt,xa,w);o[1]=y*mx(ys,1,w);o[2]=mx(zt,za,w)+BZ;}
var PIV=6.3;function wh(p,a,o){var x=p[0],y=p[1],z=p[2],k=ss(8.0,6.9,0)||0;k=1-ss(6.9,8.05,z);var hs=HS[a];x*=1-[0,.05,.10][a]*k*ss(6.0,6.9,z);var zz=z-PIV;if(z<7.9&&z>PIV)zz*=1;o[0]=x*hs;o[1]=.1+(y-.1)*hs;o[2]=tz(PIV-BZ,a)+BZ+zz*hs;}
function headZ(a,z){return tz(PIV-BZ,a)+BZ+(z-PIV)*HS[a];}
var VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 b;layout(location=3)in vec4 a;layout(location=4)in vec3 c;
uniform mat4 VP,SM;uniform vec4 R;uniform vec4 SW;uniform vec4 HD;uniform float isH,isHair,shadow;
out vec3 vP,vN,vB,vC;out vec4 vS;out vec2 vA;
void main(){vec3 q=p,m=n;
 if(isHair>.5){float w=clamp((9.3-b.z)/3.6,0.,1.);w=w*w*1.5+.10*clamp((b.z-9.2),0.,1.5);float out_=clamp(length(b.xy-vec2(0.,.1))-1.45,0.,1.);q.xy+=SW.xy*w*(.35+out_)+vec2(-b.y+.1,b.x)*SW.z*w*(.25+.75*out_);}
 if(isH>.5){vec3 o=vec3(0.,.1,HD.w);vec3 d=q-o;float cz=cos(HD.x),sz=sin(HD.x),cx=cos(HD.y),sx=sin(HD.y),cy=cos(HD.z),sy=sin(HD.z);float k=smoothstep(HD.w-.55,HD.w+.45,q.z);if(isHair>.5)k=smoothstep(HD.w-2.8,HD.w+.6,q.z);
  mat3 M=mat3(cz,sz,0.,-sz,cz,0.,0.,0.,1.)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx)*mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy);q=o+mix(d,M*d,k);m=mix(m,M*m,k);}
 else{float k=clamp((q.z-1.)/5.,0.,1.);q.x+=SW.w*k*.03;q.z+=R.w*k;if(a.y>.4)q.x+=sign(b.x)*R.w*.4*a.y;}
 if(isH>.5){q.z+=R.w;q.x+=SW.w*.03;}
 q.z=R.z+q.z*R.y;q.xy/=sqrt(R.y);
 float C=cos(R.x),S=sin(R.x);q=vec3(C*q.x-S*q.y,S*q.x+C*q.y,q.z);m=vec3(C*m.x-S*m.y,S*m.x+C*m.y,m.z);
 vP=q;vN=m;vB=b;vC=c;vA=a.xy;vS=SM*vec4(q,1.);gl_Position=(shadow>.5?SM:VP)*vec4(q,1.);}`;
var FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vP,vN,vB,vC;in vec4 vS;in vec2 vA;out vec4 O;
uniform vec3 col,col2,cam;uniform float typ,pat,frk,shadow,isH;uniform vec4 lid;uniform vec4 look;uniform sampler2DShadow SMT;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float lidz(float gx,float s){return mix(lid.x+lid.y*gx*s+lid.z*gx*gx,-.45,lid.w);}
void main(){
 float s=vB.x<0.?-1.:1.;vec3 alb=col;float gx=vB.x-s*${EX},gz=vB.z-float(${EZ});
 if(typ==4.&&gz<lidz(gx,s))discard;
 if(shadow>.5){O=vec4(1.);return;}
 vec3 N=normalize(vN);vec3 V=normalize(cam-vP);if(typ!=9.&&dot(N,V)<0.&&!gl_FrontFacing)N=-N;
 float rough=.55,spec=.25,wrap=.15,rimk=.25,ao=vA.x;vec3 emi=vec3(0.);
 if(typ==0.||typ==4.){ /* skin */
  alb*=vC*vC;rough=.50;spec=.22;wrap=.38;if(typ==4.)alb*=.93;
  if(frk>.5&&isH>.5){vec2 q=vB.xz*vec2(7.5,8.);vec2 i=floor(q);float m=0.;for(int j=0;j<9;j++){vec2 o=i+vec2(float(j%3)-1.,float(j/3)-1.);float r=h3(vec3(o,3.));vec2 c=o+.5+.36*vec2(h3(vec3(o,7.))*2.-1.,h3(vec3(o,9.))*2.-1.);m=max(m,step(.45,r)*smoothstep(.17+.09*r,.08,length(q-c)));}float zone=smoothstep(.36,.12,abs(vB.z-7.62))*smoothstep(1.25,.95,abs(vB.x))*step(vB.y,-.6);alb*=mix(vec3(1.),vec3(.62,.42,.32),m*zone*.8);}
 }else if(typ==1.){rough=.46;spec=.26;wrap=.30;float g=ns(vec3(vB.xy*9.,vB.z*2.));alb*=(.86+.28*g)*vC*1.42;}
 else if(typ==2.){rough=.85;spec=.06;wrap=.22;rimk=.5;
  float k=0.;float ar=vA.y;
  if(pat==1.){k=max(smoothstep(.02,-.02,vB.z-4.42)*smoothstep(.45,.6,ar),smoothstep(5.60,5.66,vB.z));float tr=.66-.22*clamp((vB.z-3.55)/.75,0.,1.);k=max(k,smoothstep(.03,.0,max(abs(vB.x)-tr,abs(vB.z-3.82)-.44))*step(vB.y,-.3)*(1.-smoothstep(.45,.6,ar)));float pd=max(abs(vB.x)-tr,abs(vB.z-3.82)-.44);float sd=max(abs(vB.x)-tr,abs(vB.z-3.90)-.34);if(ar<.5&&vB.y<-.3&&vB.z>3.50&&vB.z<4.26){float e=smoothstep(.085,.065,abs(abs(vB.x)-tr+.035));alb=mix(alb,col2,clamp(k,0.,1.));alb=mix(alb,vec3(.0085,.258,.227),e);k=0.;}float pr=length(vec2(vB.z-4.86,vB.y-.02));if(ar>.45&&vB.x>0.&&abs(vB.x)>1.12){float d=smoothstep(.24,.225,pr);alb=mix(alb,vec3(.0085,.258,.227),d);alb=mix(alb,vec3(.03,.40,.36),d*smoothstep(.03,.015,abs(pr-.17)));}}
  if(pat==2.)k=smoothstep(.42,.58,ar);
  if(pat==3.){float e=vB.z-(4.72-.42*abs(vB.x));if(ar>.5)e=vB.z-4.45;k=smoothstep(-.02,.02,e);float st=smoothstep(.05,.03,abs(e+.10));alb=mix(alb,vec3(.93,.86,.72),st);}
  if(pat==4.){k=smoothstep(-.02,.02,vB.z-5.02-.05*abs(vB.x));float st=smoothstep(.045,.03,abs(vB.z-4.30-.22*abs(vB.x)))*(1.-ar)+smoothstep(.06,.04,abs(vB.z-4.20))*ar;k=max(k,st);}
  if(pat==5.)k=smoothstep(.05,.03,abs(vB.z-3.05))+smoothstep(.05,.03,abs(vB.z-3.72))*ar;
  if(pat==6.){k=smoothstep(.055,.04,abs(vB.z-3.92))*(1.-ar)+smoothstep(.055,.04,abs(vB.z-4.10))*(1.-ar);}
  if(pat==7.){float sx=abs(vB.x)-.52;k=smoothstep(.10,.07,abs(vB.y-.02))*step(.18,sx);}
  if(pat==8.){float y=smoothstep(.022,.010,abs(vB.z-5.02-.03*abs(vB.x)));float sm=smoothstep(.020,.009,abs(abs(vB.x)-.80))*step(vB.z,5.0)*(1.-ar);vec2 pk=abs(vec2(abs(vB.x)-.60,vB.z-4.62))-vec2(.17,.20);float pb=abs(max(pk.x,pk.y));float pp=smoothstep(.022,.010,pb)*step(max(pk.x,pk.y),.03)*step(vB.y,0.)*(1.-ar);k=clamp(y+sm+pp,0.,1.)*.9*step(.35,fract((vB.x+vB.z+vB.y)*9.));alb*=.80+.45*ns(vB*vec3(5.,5.,2.));}
  if(pat==9.){k=smoothstep(.02,-.02,vB.y-.02*abs(vB.x)+.72);float hl=smoothstep(-.02,.02,vB.y-.16)*step(vB.z,.56);alb=mix(alb,col2,hl);alb=mix(alb,vec3(.86,.85,.81),k*step(vB.z,.52));k=0.;}
  alb=mix(alb,col2,clamp(k,0.,1.));
  vec3 q=vB*34.;float e=.35,b0=ns(q);vec3 g=vec3(ns(q+vec3(e,0,0))-b0,ns(q+vec3(0,e,0))-b0,ns(q+vec3(0,0,e))-b0);N=normalize(N-g*.40);alb*=.94+.12*b0;
 }else if(typ==3.){ /* eye */
  float ks=1.24;float x=(gx+s*.030-look.x)*ks,z=(gz-look.y)*ks,r=length(vec2(x,z));alb=vec3(.93,.93,.95);float a=atan(z,x);vec3 ir=col*(.75+.75*clamp(-z/.30+.35,0.,1.))*(1.+.10*sin(a*23.)*step(.17,r));ir=mix(ir,col*.25,smoothstep(.27,.30,r));alb=mix(alb,ir,smoothstep(.322,.310,r));alb=mix(alb,vec3(.008),smoothstep(.190,.178,r));
  float up=lidz(gx,s);up=min(up,.385-.80*gx*gx);alb*=mix(.50,1.,smoothstep(0.,.20,up-gz));emi=vec3(1.)*(smoothstep(.088,.074,length(vec2(gx*1.2+.13,gz*1.2-.14)))+.75*smoothstep(.045,.034,length(vec2(gx*1.2-.12,gz*1.2+.13))));rough=.2;spec=.12;wrap=.4;rimk=0.;ao=max(ao,.85);
 }else if(typ==5.){rough=.25;spec=.9;wrap=.2;} /* metal */
 else if(typ==6.){rough=.35;spec=.5;wrap=.15;} /* plastic */
 else if(typ==10.){O=vec4(pow(col*(1.15+.55*sin(look.z*3.2)),vec3(.4545)),1.);return;}
 else if(typ==7.){rough=.7;spec=.1;wrap=.3;ao=max(ao,.8);} /* teeth, mouth line */
 else if(typ==9.){vec3 R=reflect(-V,N);float g=.35+.45*smoothstep(-.2,.9,R.z)+.5*smoothstep(.93,.97,abs(fract((vB.x+vB.z)*.62)));O=vec4(mix(col,vec3(1.),g*.35)*lid.z,1.)*1.;float al=lid.x;O=vec4(pow(mix(col,vec3(1.),g*.30),vec3(.4545))*al,al);return;}
 vec3 K=normalize(vec3(-.52,-.74,.62)),F=normalize(vec3(.80,-.50,.18)),B=normalize(vec3(.35,.85,.55));
 vec3 q=vS.xyz/vS.w*.5+.5;float sh=0.;for(int i=0;i<9;i++)sh+=texture(SMT,vec3(q.xy+(vec2(float(i%3),float(i/3))-1.)*.0016,q.z-.0045));sh/=9.;
 float nk=(dot(N,K)+wrap)/(1.+wrap),dk=max(nk,0.);vec3 kd=vec3(dk);if(typ==0.||typ==4.){kd=vec3(pow(dk,.82),pow(dk,1.05),pow(dk,1.12));}
 float shs=mix(1.,sh,smoothstep(-.05,.25,dot(N,K)));if(typ==3.)shs=mix(1.,shs,.5);
 vec3 lit=vec3(1.72,1.64,1.52)*kd*mix(vec3(.14,.11,.11)*(typ==0.?2.6:1.),vec3(1.),shs);
 lit+=vec3(.34,.42,.52)*max(dot(N,F)*.6+.4,0.)*ao;lit+=mix(vec3(.46,.38,.34),vec3(.74,.82,.92),N.z*.5+.5)*(typ==0.||typ==4.?1.18:.92)*mix(ao,1.,typ==0.?.35:0.);
 vec3 Hh=normalize(K+V);float nh=max(dot(N,Hh),0.),p=2./(rough*rough*rough*rough+.002);float sp=spec*(p+8.)*.0397*pow(nh,p)*shs*max(dot(N,K),0.)*2.2;
 float fr=pow(1.-max(dot(N,V),0.),3.5);vec3 c=alb*lit*.60;
 if(typ==5.){vec3 R=reflect(-V,N);c=alb*(.30+1.25*smoothstep(-.3,.9,R.z)+.9*pow(max(dot(R,K),0.),14.))*mix(.65,1.,ao)*(.55+.45*shs);}
 c+=sp*(typ==1.?mix(vec3(1.),alb*3.,.5):vec3(1.))*mix(.5,1.,ao);c+=(alb*.6+.10)*vec3(1.,.95,.85)*fr*max(dot(N,B)*.7+.45,0.)*rimk*3.*ao;c+=emi;
 c=c*(1.+c*.12)/(1.+c*.30);O=vec4(pow(c,vec3(.4545)),1.);}`;
function hex(h){var r=[1,3,5].map(function(i){var x=parseInt(h.substr(i,2),16)/255;return x>.04045?Math.pow((x+.055)/1.055,2.4):x/12.92;});return r;}
function dk(c,f){return c.map(function(x){return x*f;});}
function mul(a,b){var o=new Float32Array(16);for(var i=0;i<4;i++)for(var j=0;j<4;j++){var s=0;for(var k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s;}return o;}
function look(e,t,u){var z=nz([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),x=nz(cr(u,z)),y=cr(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dt(x,e),-dt(y,e),-dt(z,e),1]);}
function nz(a){var l=Math.hypot(a[0],a[1],a[2]);return[a[0]/l,a[1]/l,a[2]/l];}function cr(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}function dt(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
/* catalogues */
var PAL=[['Глубокий синий','#173F50'],['Бирюзовый ÖRLE','#178B83'],['Тёплый золотой','#E7B64E'],['Мягкий кремовый','#F4E8D1'],['Лавандовый','#8D79BA'],['Коралловый','#E98D66']];
var HAIRC=[['Чёрные','#1E1715'],['Каштановые','#4A2817'],['Русые','#8A5A35'],['Рыжие','#B9481A'],['Светлые','#DDB06A']];
var SKIN=['#F7D3B8','#F1C09B','#D2946A','#99593A','#623A26'],EYEC=[['Карие','#6B3E1E'],['Голубые','#3E7FB8'],['Зелёные','#4E8C4A'],['Серые','#7D858C']];
var EYES=[['Круглые',[.45,0,0]],['Миндаль',[.30,.10,-.60]],['Узкие',[.17,.14,-.28]],['Мягкие',[.28,-.22,0]]];
var FACE=[['Спокойная улыбка','calm'],['Уверенный взгляд','smirk'],['Задорная ухмылка','grin']],BROW=[['Мягкие','soft'],['Густые','thick'],['Дугой','arch']];
var HAIR={spiky:'Вихры',part:'Пробор',curly:'Кудри',fringe:'Чёлка',bob:'Каре',long:'Длинные',braids:'Косы',pony:'Хвост',crop:'Короткая',dreads:'Дреды',bun:'Пучок'};
var TOP={hoodie:['Худи','hoodie',1],tee:['Футболка','tee',6],vest:['Жилет','vest',0],dress:['Платье','dress',0],bomber:['Бомбер','jacket',2],wind:['Ветровка','jacket',3],tech:['Techwear','jacket',4],denim:['Джинсовка','jacket',8],star:['Золотой бомбер','jacket',2],coat:['Пальто','chapan',5],chapan:['Чапан','chapan',0]};
var LOW={jeans:['Джинсы','pants'],shorts:['Шорты','shorts'],cargo:['Карго','pants'],jogger:['Джоггеры','pants']},SHOE={low:'Кеды',high:'Высокие кеды',chunk:'Массивные'};
var SIG={bandana:'Бандана',scarf:'Шарф',badge:'Значок Ö'};
var HEAD={cap:'Кепка',capb:'Кепка назад',beanie:'Бини',phones:'Наушники',gphones:'Золотые наушники',neck:'Наушники на шее',band:'Повязка',crown:'Корона'},GL={round:'Круглые',square:'Квадратные',visor:'Спортивные',sun:'Солнечные'},BAG={backpack:'Рюкзак',sling:'Слинг',belt:'Поясная сумка'};
var RARE={medals:'Значки сезона',pin:'Перо‑значок',watch:'Смарт‑часы',patch:'Живая нашивка'};
var CAT=[{hair:['fringe','curly','braids','bob','spiky','pony','part','long'],top:['hoodie','tee','vest','dress','chapan'],low:['jeans','shorts','jogger'],shoe:['low','high'],head:['cap','beanie','band','phones','crown'],gl:['round','square'],bag:['backpack','belt'],rare:['pin','medals']},
 {hair:['spiky','part','curly','bob','braids','dreads','crop','fringe','pony','long'],top:['hoodie','wind','vest','denim','bomber','tee','star'],low:['jeans','cargo','shorts','jogger'],shoe:['low','high','chunk'],head:['phones','cap','capb','neck','beanie','gphones'],gl:['round','square','visor'],bag:['backpack','sling','belt'],rare:['pin','medals','watch','patch']},
 {hair:['crop','part','bun','dreads','long','bob','curly','pony','spiky'],top:['tech','coat','denim','bomber','hoodie','chapan','star'],low:['cargo','jogger','jeans'],shoe:['chunk','high','low'],head:['neck','capb','beanie','phones','gphones'],gl:['square','sun','visor','round'],bag:['sling','backpack','belt'],rare:['pin','watch','medals','patch']}];
var B0={v:2,skin:1,eye:0,es:0,face:0,brow:0,frk:0,lc:-1,hdc:1,head:'',gl:'',bag:'',pin:0,medals:0,watch:0,patch:0,name:'Арман'},mk=function(o){return Object.assign({},B0,o);};
var DEF=[mk({age:0,g:1,face:2,frk:1,hair:'braids',hc:1,top:'hoodie',tc:4,ac:2,low:'jeans',shoe:'low',sc:5,sig:'bandana',bag:'backpack',bc:5}),
 mk({age:1,g:0,brow:1,hair:'spiky',hc:2,top:'hoodie',tc:0,ac:5,low:'jeans',shoe:'low',sc:1,sig:'bandana',gl:'round',bag:'backpack',bc:0}),
 mk({age:2,g:1,skin:0,eye:2,es:1,face:1,brow:2,hair:'bun',hc:0,top:'tech',tc:0,ac:1,low:'cargo',shoe:'high',sc:5,sig:'badge',head:'neck',bag:'sling',bc:0,watch:1})];
var FR=[[5.45,11.4],[5.62,12.0],[6.35,13.6]];
/* stills for the other screens: full figure and portrait */
function shots(E,s){var r={v:1,name:s.name||'Герой'};[['full',342,600,{yaw:.14,cz:FR[s.age][0],h:FR[s.age][1]}],['head',220,220,{yaw:.12,cz:headZ(s.age,8.15),h:5.0*HS[s.age]}]].forEach(function(q){var c=document.createElement('canvas');c.width=q[1];c.height=q[2];q[3].dpr=1;if(E.paint(c,s,q[3]))r[q[0]]=c.toDataURL('image/webp',.88);});return r;}
function list(s){var o=[],c=function(i){return hex((PAL[i]||PAL[1])[1]);},hc=s.hc<5?hex(HAIRC[s.hc][1]):c(s.hc-5),tc=s.top==='denim'?[.055,.13,.27]:s.top==='star'?[.62,.34,.05]:c(s.tc),ac=s.top==='denim'?[.80,.55,.18]:c(s.ac),lc=s.lc<0?(s.age===2?[.035,.045,.062]:[.036,.080,.165]):c(s.lc),lk=s.lc<0?[.22,.27,.33]:dk(lc,.72),sc=c(s.sc),bc=c(s.bc),hd=c(s.hdc),tp=TOP[s.top]||TOP.hoodie,pat=tp[2];
 var M={skin:[0,hex(SKIN[s.skin])],hair:[1,hc],main:[2,tc,ac,pat],rib:[2,s.top==='denim'?[.042,.10,.21]:pat===2||pat===4?ac:pat===1&&s.top==='hoodie'?(s.tc===1?dk(ac,.9):[.0085,.258,.227]):dk(tc,.72)],inner:[2,s.top==='chapan'?[.88,.80,.64]:s.top==='tech'||s.top==='coat'?[.05,.07,.10]:[.82,.78,.70]],white:[6,[.90,.90,.88]],gold:[5,[.80,.46,.08]],low:[2,lc,ac,s.low==='jogger'?7:0],cuff:[2,s.low==='jogger'||s.low==='cargo'?dk(lc,.82):lk],shoe:[2,sc,ac,9],sole:[6,[.88,.87,.84]],sock:[0,hex(SKIN[s.skin])],eye:[3,hex(EYEC[s.eye][1])],lid:[4,hex(SKIN[s.skin])],lip:[0,dk(hex(SKIN[s.skin]),.72)],line:[7,[.22,.055,.04]],teeth:[7,[.92,.91,.86]],tongue:[7,[.60,.12,.11]],brow:[1,s.hc<5?dk(hc,.42):dk(hc,.6)],metal:[6,[.62,.60,.56]],glow:[10,[.10,.85,.75]],acc2:[2,hex('#E98D66')],frame:[6,[.055,.07,.10]],strap:[2,[.24,.125,.065]],lash:[7,[.012,.008,.008]],dark:[6,[.022,.032,.045]],brand:[2,hex('#178B83')],acc:[2,hd],accb:[2,dk(hd,.55)],cream:[2,[.82,.74,.58]],shade:[9,[.02,.05,.08],.93],visor:[9,[.02,.35,.42],.72]};
 var add=function(p,ov){if(p)o.push([p,ov?Object.assign({},M,ov):M]);};
 var f=FACE[s.face][1];add(f==='grin'?'head_grin':'head_calm');if(f!=='grin')add('mouth_'+f);add('eyes');add('lids');add(s.g?'lash_g':'lash_b');add('brow_'+BROW[s.brow][1]);add('hair_'+s.hair);
 add('body');add('top_'+tp[1]);if(s.top==='vest')add('top_tee',{main:[2,[.86,.80,.68]]});if(tp[1]!=='jacket'||s.top==='bomber'){if(s.top!=='coat'&&tp[1]!=='vest')add('deco_'+tp[1],s.top==='tee'?{}:{});}else add('deco_jacket',{white:[6,[.03,.04,.05]]});
 if(s.top!=='dress')add('low_'+LOW[s.low][1]);if(s.low==='cargo'&&s.top!=='dress')add('low_cargo');add('shoe_low',s.shoe==='chunk'?{sole:[6,[.88,.87,.84]]}:null);if(s.shoe==='high')add('shoe_high');if(s.shoe==='chunk')add('shoe_chunk',{sole:[6,[.90,.89,.86]]});if(s.watch)add('acc_watch');if(s.medals)add('acc_medals');if(s.patch)add('acc_patch');
 add('sig_'+s.sig);var h=s.head;if(h)add(h==='neck'?'acc_neckphones':h==='capb'?'acc_cap':h==='gphones'?'acc_phones':'acc_'+h,h==='gphones'?{acc:[5,[.80,.46,.08]],cream:[2,[.05,.05,.06]]}:h==='phones'||h==='neck'?{acc:[6,hd],cream:[2,dk(hd,.35)]}:h==='band'?{}:{accb:[2,ac]});if(s.gl)add('acc_'+s.gl);if(s.bag)add('acc_'+s.bag,{acc:[2,bc],accb:[2,s.bag==='backpack'?ac:dk(bc,.5)]});if(s.pin)add('acc_feather');return o;}
var SCH=['cap','capb','beanie'];
function make(){var cv=document.createElement('canvas'),g=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true});if(!g||!geo())return null;
 function sh(t,s){var o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.log(g.getShaderInfoLog(o));return o;}
 var P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,VS));g.attachShader(P,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))return null;
 var U={};['VP','SM','R','SW','HD','isH','isHair','shadow','col','col2','cam','typ','pat','frk','lid','look','SMT'].forEach(function(n){U[n]=g.getUniformLocation(P,n);});
 var SZ=1536,st=g.createTexture();g.bindTexture(g.TEXTURE_2D,st);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,SZ,SZ);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
 var fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,st,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);g.bindFramebuffer(g.FRAMEBUFFER,null);
 var cache={};
 function mesh(part,i,age,gd,x){var key=part+i+'|'+age+gd+x;if(cache[key])return cache[key];var d=G.parts[part][i],n=d.n,q=new Int16Array(bin,d.p,n*3),a=new Uint8Array(bin,d.a,n*4),f=new Uint16Array(bin,d.i,d.t*3),b=new Float32Array(n*3),p=new Float32Array(n*3),N=new Float32Array(n*3),o=[0,0,0],k,v=[0,0,0];for(k=0;k<n*3;k++)b[k]=q[k]/2400;
  var hat=x.indexOf('H')>=0&&part.indexOf('hair_')===0,rev=x.indexOf('R')>=0&&part==='acc_cap';
  for(k=0;k<n;k++){v[0]=b[k*3];v[1]=b[k*3+1];v[2]=b[k*3+2];
   if(hat&&v[2]>8.55){var ex=v[0]/1.70,ey=(v[1]-.08)/1.68,ez=(v[2]-8.42)/1.74,r=Math.hypot(ex,ey,Math.max(ez,0)),m=ss(8.75,9.05,v[2]);if(r>1){var kk=mx(1,1/r,m);v[0]*=kk;v[1]=.08+(v[1]-.08)*kk;v[2]=mx(v[2],8.42+(v[2]-8.42)/r,m);}}
   if(rev){v[0]=-v[0];v[1]=.2-v[1];}
   if(x.indexOf('L')>=0&&part==='top_chapan'){var w0=1-ss(.3,.6,a[k*4+1]/255);if(v[2]<3.9){v[0]*=1+.05*(3.9-v[2])*w0;v[2]-=(3.9-v[2])*1.15*w0;}}
   if(d.h)wh(v,age,o);else wb(v,a[k*4+1]/255,age,gd,o);p[k*3]=o[0];p[k*3+1]=o[1];p[k*3+2]=o[2];}
  if(part==='body'){var t=[],full=x.indexOf('F')>=0,sho=x.indexOf('S')>=0,dr=x.indexOf('D')>=0;for(k=0;k<f.length;k+=3){var A=f[k],z=b[A*3+2],w=a[A*4+1]/255,hide=w>.5?(full?z>3.62:z>4.86):(z>2.95&&z<5.55)||(z<.62)||(dr?z>2.4&&z<5.55:sho?z>2.15&&z<5.55:z>.98&&z<5.55);if(!hide)t.push(f[k],f[k+1],f[k+2]);}f=new Uint16Array(t);}
  for(k=0;k<f.length;k+=3){var i0=f[k]*3,i1=f[k+1]*3,i2=f[k+2]*3,ux=p[i1]-p[i0],uy=p[i1+1]-p[i0+1],uz=p[i1+2]-p[i0+2],wx=p[i2]-p[i0],wy=p[i2+1]-p[i0+1],wz=p[i2+2]-p[i0+2],nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz_=ux*wy-uy*wx;[i0,i1,i2].forEach(function(j){N[j]+=nx;N[j+1]+=ny;N[j+2]+=nz_;});}
  for(k=0;k<n*3;k+=3){var l=Math.hypot(N[k],N[k+1],N[k+2])||1;N[k]/=l;N[k+1]/=l;N[k+2]/=l;}
  var va=g.createVertexArray();g.bindVertexArray(va);function buf(l,ar,s,ty,no,strd){var B=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,B);g.bufferData(g.ARRAY_BUFFER,ar,g.STATIC_DRAW);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,s,ty,no,strd||0,0);}
  buf(0,p,3,g.FLOAT,false);buf(1,N,3,g.FLOAT,false);buf(2,b,3,g.FLOAT,false);buf(3,a,4,g.UNSIGNED_BYTE,true);if(d.c!==undefined)buf(4,new Uint8Array(bin,d.c,n*4),3,g.UNSIGNED_BYTE,true,4);else{g.disableVertexAttribArray(4);}
  var E=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,E);g.bufferData(g.ELEMENT_ARRAY_BUFFER,f,g.STATIC_DRAW);g.bindVertexArray(null);return cache[key]={va:va,n:f.length,h:d.h,m:d.m,c:d.c!==undefined};}
 /* v: yaw, cz, h, blink, look, sway, nod etc. */
 return {paint:function(target,s,v,only){var w=target.clientWidth||target.width,h=target.clientHeight||target.height,D=Math.min(2,window.devicePixelRatio||1);D=v.dpr||D;var W=Math.round(w*D),H=Math.round(h*D);if(!W||!H)return false;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  var age=s.age,hat=SCH.indexOf(s.head)>=0,full=['tee','vest','dress'].indexOf(s.top)<0,x=(hat?'H':'')+(s.head==='capb'?'R':'')+(full?'F':'')+(s.top==='coat'?'L':'')+(s.top==='dress'?'D':s.low==='shorts'?'S':''),items=[];
  (only||list(s)).forEach(function(q){(G.parts[q[0]]||[]).forEach(function(d,i){var m=mesh(q[0],i,age,s.g,q[0]==='body'?x:x.replace(/[FSD]/g,''));var mt=q[1][m.m];if(mt)items.push([m,mt,q[0].indexOf('hair_')===0&&m.m==='hair']);});});
  var fh=v.h,cz=v.cz,fv=v.fov||.165,dist=fh/2/Math.tan(fv),e=v.el||.06,cam=[ (v.cx||0),-dist*Math.cos(e),cz+dist*Math.sin(e)],n=Math.max(.3,dist-7),f=dist+7,t=Math.tan(fv),pr=new Float32Array([1/(t*W/H),0,0,0,0,1/t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]),VP=mul(pr,look(cam,[(v.cx||0),0,cz],[0,0,1]));
  var top=age===0?10.8:age===1?11.7:13,mid=top/2,K=nz([-.52,-.74,.62]),r=top*.56,LV=look([K[0]*20,K[1]*20,mid+K[2]*20],[0,0,mid],[0,0,1]),SMm=mul(new Float32Array([1/r,0,0,0,0,1/r,0,0,0,0,-1/14,0,0,0,-20/14,1]),LV);
  g.useProgram(P);g.uniformMatrix4fv(U.VP,false,VP);g.uniformMatrix4fv(U.SM,false,SMm);g.uniform4f(U.R,v.yaw||0,v.sq||1,v.j||0,v.br||0);var sw=v.sw||[0,0,0,0];g.uniform4f(U.SW,sw[0],sw[1],sw[2],sw[3]);var hd=v.hd||[0,0,0];g.uniform4f(U.HD,hd[0],hd[1],hd[2],headZ(age,6.3));g.uniform3f(U.cam,cam[0],cam[1],cam[2]);var E=EYES[s.es][1],sm=v.squint||0;g.uniform4f(U.lid,E[0]-sm,E[1],E[2],v.blink||0);g.uniform4f(U.look,v.lx||0,v.ly||0,v.time||0,0);g.uniform1f(U.frk,s.frk);g.uniform1i(U.SMT,0);
  g.enable(g.DEPTH_TEST);g.disable(g.BLEND);
  function pass(shd){g.uniform1f(U.shadow,shd);items.forEach(function(q){var m=q[0],c=q[1];if(shd&&c[0]===9)return;if(!shd){g.uniform1f(U.typ,c[0]);g.uniform3fv(U.col,c[1]);g.uniform3fv(U.col2,c[2]&&c[2].length?c[2]:c[1]);g.uniform1f(U.pat,c[3]||0);if(c[0]===9){g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.uniform4f(U.lid,c[2],0,1,0);}}else g.uniform1f(U.typ,c[0]);g.uniform1f(U.isH,m.h);g.uniform1f(U.isHair,q[2]?1:0);if(!m.c)g.vertexAttrib3f(4,1,1,1);g.bindVertexArray(m.va);g.drawElements(g.TRIANGLES,m.n,g.UNSIGNED_SHORT,0);if(c[0]===9)g.disable(g.BLEND);});g.bindVertexArray(null);}
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,SZ,SZ);g.clear(g.DEPTH_BUFFER_BIT);pass(1);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,st);g.viewport(0,0,W,H);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);pass(0);
  if(target.width!==W||target.height!==H){target.width=W;target.height=H;}var x2=target.getContext('2d');x2.clearRect(0,0,W,H);x2.drawImage(cv,0,0);return true;}};}
/* thumbnails: what to draw and how to frame it, in the current age */
function thumb(E,t,s,kind,k){var q=Object.assign({},s,kind==='face'||kind==='es'?{}:{frk:0}),L=null,v={yaw:.35,dpr:2,fov:.07},a=s.age,by=function(z){return tz(z,a)+BZ;},hz=headZ(a,8.2),only=function(st,ps){return list(st).filter(function(x){return ps.some(function(p){return x[0].indexOf(p)===0;});});};
 if(kind==='hair'){q.hair=k;q.head='';q.gl='';L=only(q,['hair_']);L.unshift(['blank',{skin:[0,hex('#F3D3B4')]}]);var lg=k==='long'||k==='braids';v.cz=hz+(lg?-.55:.12)*HS[a];v.h=(lg?6.0:4.9)*HS[a];if(k==='bun'||k==='spiky')v.cz+=.35;if(k==='pony'){v.cz+=.2;v.yaw=-.2;v.cx=.5;}}
 if(kind==='es'||kind==='face'||kind==='brow'||kind==='frk'){q[kind]=k;q.head='';q.gl='';L=only(q,['head_','mouth_','eyes','lids','lash','brow','hair_']);v.yaw=.12;v.cz=headZ(a,kind==='face'?7.65:kind==='frk'?7.75:8.2);v.h=(kind==='face'?2.7:kind==='frk'?2.3:2.4)*HS[a];}
 if(kind==='top'){q.top=k;L=only(q,['top_','deco_']);v.cz=by(k==='dress'?3.85:4.35);v.h=(k==='dress'?5:4.6)*[1,1.1,1.22][a];}
 if(kind==='low'){q.low=k;q.top='tee';L=only(q,['low_']);v.cz=by(k==='shorts'?2.7:2.0);v.h=(k==='shorts'?2.7:3.9)*[1,1.24,1.5][a];}
 if(kind==='shoe'){q.shoe=k;L=only(q,['shoe_']).map(function(x){return[x[0],Object.assign({},x[1],{sock:null})];});v.cz=.95;v.h=2.7;v.yaw=.6;v.el=.25;}
 if(kind==='sig'){q.sig=k;L=only(q,k==='badge'?['top_','sig_']:['sig_']);v.cz=by(k==='badge'?4.95:k==='scarf'?5.05:5.15);v.h=k==='badge'?1.9:3.1;v.yaw=.12;if(k==='badge')v.cx=.45;}
 if(kind==='head'){q.head=k;L=only(q,['acc_']).filter(function(x){return /cap|beanie|phones|band|crown/.test(x[0]);});v.cz=k==='neck'?by(5.8):headZ(a,k==='phones'?8.9:k==='crown'?10.2:k==='band'?9.0:9.45);v.h=(k==='neck'?3.3:k==='crown'?2.6:4.8)*HS[a];v.yaw=k==='capb'?-.7:.6;v.el=k==='band'?.3:.12;}
 if(kind==='rare'&&k==='pin')kind='pin';if(kind==='rare'){q[k]=1;L=only(q,k==='medals'?['top_','acc_medals']:k==='patch'?['top_','acc_patch']:['acc_watch']);if(k==='watch'){var wo=[0,0,0];wb([1.72,-.2,2.98],1,a,s.g,wo);v.cz=wo[2];v.cx=wo[0]*.93;v.h=1.0;v.yaw=.35;v.cx=wo[0]*Math.cos(.35)+.12;}else{v.cz=by(k==='patch'?4.85:4.66);v.cx=k==='patch'?0:-.62;v.h=k==='patch'?1.7:1.6;v.yaw=k==='patch'?1.25:.35;}}
 if(kind==='gl'){q.gl=k;L=only(q,['acc_'+k]);v.cz=headZ(a,EZ);v.h=4.1*HS[a];v.yaw=.25;v.cx=.35;}
 if(kind==='bag'){q.bag=k;L=only(q,['acc_'+k]);v.cz=by(k==='belt'?3.25:4.45);v.h=(k==='belt'?3.2:4.0)*[1,1.05,1.15][a];v.yaw=k==='backpack'?2.55:.35;}
 if(kind==='pin'){q.pin=1;L=only(q,['top_','acc_feather']);v.cz=by(5.0);v.h=1.7;v.cx=-.5;v.yaw=0;}
 return E.paint(t,q,v,L);}
window.OrleAvatar={FR:FR,shots:shots,RARE:RARE,make:make,thumb:thumb,headZ:headZ,PAL:PAL,HAIRC:HAIRC,SKIN:SKIN,EYEC:EYEC,EYES:EYES,FACE:FACE,BROW:BROW,HAIR:HAIR,TOP:TOP,LOW:LOW,SHOE:SHOE,SIG:SIG,HEAD:HEAD,GL:GL,BAG:BAG,CAT:CAT,DEF:DEF};
})();
