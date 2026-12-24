/* ÖRLE animation kit: synthesized sound, sprite player, puppet faces, reward scene */
(function(){
var AC=null,muted=false,TAU=Math.PI*2;
function ctx(){if(!AC){var A=window.AudioContext||window.webkitAudioContext;if(!A)return null;AC=new A();}if(AC.state==='suspended')AC.resume();return AC;}
/* ---------- sound ---------- */
function mk(c){if(c._o)return c._o;var o=c.createDynamicsCompressor();o.threshold.value=-16;o.ratio.value=9;o.attack.value=.002;o.release.value=.12;var g=c.createGain();g.gain.value=.62;o.connect(g);var lm=c.createWaveShaper(),cu=new Float32Array(1025);for(var j=0;j<1025;j++){var xx=j/512-1;cu[j]=Math.tanh(xx*1.25)/Math.tanh(1.25)*.96;}lm.curve=cu;g.connect(lm);lm.connect(c.destination);var pre=c.createGain();pre.gain.value=2.3;pre.connect(o);
 var L=c.sampleRate*1.6|0,b=c.createBuffer(2,L,c.sampleRate);for(var k=0;k<2;k++){var d=b.getChannelData(k),s=k*77+5;for(var i=0;i<L;i++){s=(s*16807)%2147483647;d[i]=(s/1073741824-1)*Math.pow(1-i/L,2.6);}}
 var v=c.createConvolver();v.buffer=b;var vg=c.createGain();vg.gain.value=.22;v.connect(vg);vg.connect(o);c._o={o:pre,v:v};
 var n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),q=n.getChannelData(0),z=9;for(i=0;i<q.length;i++){z=(z*16807)%2147483647;q[i]=z/1073741824-1;}c._o.n=n;return c._o;}
function tone(c,t,f,d,o){o=o||{};var m=mk(c),s=c.createOscillator(),g=c.createGain();s.type=o.type||'sine';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.td||d));var a=o.a||.005,v=o.v||.3;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);if(o.hold)g.gain.setValueAtTime(v,t+a+o.hold);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(g);g.connect(m.o);if(o.rev)g.connect(m.v);if(o.vib){var l=c.createOscillator(),lg=c.createGain();l.frequency.value=o.vib;lg.gain.value=f*.02;l.connect(lg);lg.connect(s.frequency);l.start(t);l.stop(t+d);}s.start(t);s.stop(t+d+.02);}
function noise(c,t,d,o){o=o||{};var m=mk(c),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=m.n;s.loop=true;f.type=o.type||'bandpass';f.Q.value=o.q||1;f.frequency.setValueAtTime(o.f||1000,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+d);var v=o.v||.3,a=o.a||.01;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(m.o);if(o.rev)g.connect(m.v);s.start(t,(t*7.3)%1);s.stop(t+d+.02);}
var N=function(k){return 440*Math.pow(2,(k-69)/12);};
var FX={
 pop:function(c,t,o){tone(c,t,o.f||520,.11,{to:(o.f||520)*1.9,v:.22,type:'sine'});},
 tap:function(c,t){tone(c,t,300,.07,{to:180,v:.25,type:'triangle'});noise(c,t,.03,{f:3000,v:.08});},
 whoosh:function(c,t,o){noise(c,t,o.d||.45,{f:400,to:2600,v:.22,q:.8,a:.12,rev:1});},
 fall:function(c,t){tone(c,t,1100,.42,{to:220,v:.10,type:'triangle'});noise(c,t,.4,{f:2200,to:400,v:.10,a:.1});},
 boom:function(c,t){tone(c,t,260,.24,{to:90,v:.5,type:'triangle'});tone(c,t,150,.62,{to:38,td:.22,v:.95});tone(c,t,75,.5,{to:32,v:.6,type:'triangle'});noise(c,t,.22,{type:'lowpass',f:900,to:120,v:.6,rev:1});noise(c,t+.01,.06,{f:2600,v:.15});},
 rattle:function(c,t,o){for(var i=0;i<3;i++){noise(c,t+i*.055,.045,{f:1500+i*300,v:.20,q:3});tone(c,t+i*.055,190+i*30+(o.k||0)*40,.05,{type:'square',v:.05});}},
 creak:function(c,t){tone(c,t,170,.24,{to:340,type:'sawtooth',v:.05,vib:28});noise(c,t,.22,{f:700,to:1500,v:.10,q:6});},
 burst:function(c,t){noise(c,t,.9,{type:'highpass',f:1800,v:.22,a:.01,rev:1});tone(c,t,110,.5,{to:50,v:.5});},
 fanfare:function(c,t){[[0,67],[.13,72],[.26,76],[.40,79]].forEach(function(n,i){var d=i===3?1.1:.2;[0,-12].forEach(function(k,j){tone(c,t+n[0],N(n[1]+k),d,{type:j?'triangle':'sawtooth',v:j?.2:.075,a:.012,hold:d*.35,rev:1});});});[60,64,67,72].forEach(function(n){tone(c,t+.40,N(n),1.3,{type:'triangle',v:.10,a:.02,hold:.4,rev:1});});},
 sparkle:function(c,t,o){var s=[84,88,91,96,100,103];for(var i=0;i<(o.n||6);i++)tone(c,t+i*.06,N(s[i%6]),.5,{v:.07,rev:1});},
 letter:function(c,t,o){tone(c,t,N(72+[0,2,4,7,9,12,14,16][(o.k||0)%8]),.22,{type:'triangle',v:.17,rev:1});},
 coin:function(c,t,o){var f=1180*Math.pow(1.022,o.k||0);tone(c,t,f,.09,{type:'square',v:.035});tone(c,t+.025,f*1.5,.12,{v:.06});},
 ding:function(c,t){tone(c,t,N(88),.9,{v:.16,rev:1});tone(c,t,N(95),.7,{v:.07,rev:1});},
 flap:function(c,t){noise(c,t,.20,{type:'lowpass',f:900,to:220,v:.42,a:.05});},
 hop:function(c,t){tone(c,t,240,.20,{to:560,v:.2,type:'triangle'});},
 land:function(c,t){tone(c,t,140,.16,{to:60,v:.4});noise(c,t,.07,{type:'lowpass',f:700,v:.2});},
 gasp:function(c,t){tone(c,t,420,.24,{to:980,v:.16,type:'triangle'});noise(c,t,.22,{f:1600,to:3400,v:.09,a:.06});},
 sad:function(c,t){tone(c,t,N(67),.42,{to:N(65),v:.15,type:'triangle',rev:1});tone(c,t+.36,N(63),.8,{to:N(60),v:.15,type:'triangle',vib:5,rev:1});},
 think:function(c,t){[72,76,74].forEach(function(n,i){tone(c,t+i*.2,N(n),.16,{v:.13,type:'triangle',rev:1});});},
 brave:function(c,t){[[0,60],[.12,60],[.24,67]].forEach(function(n,i){tone(c,t+n[0],N(n[1]),i===2?.6:.14,{type:'sawtooth',v:.07,rev:1});tone(c,t+n[0],N(n[1]-12),i===2?.6:.14,{type:'triangle',v:.2});});},
 heart:function(c,t){[76,79,84].forEach(function(n,i){tone(c,t+i*.11,N(n),.5,{v:.12,rev:1});});},
 yawn:function(c,t){tone(c,t,300,.9,{to:170,v:.13,type:'triangle',a:.25,vib:4});},
 snore:function(c,t){noise(c,t,.7,{f:240,to:380,v:.14,a:.3,q:3});},
 spin:function(c,t){noise(c,t,.7,{f:600,to:2400,v:.16,a:.25,q:1.5});},
 voice:function(c,t,o){var p=o.p||1,k=o.k||0,f=230*p*(1+.16*Math.sin(k*2.4)+.08*Math.sin(k*5.1));tone(c,t,f,.075,{to:f*(k%3?1.12:.88),type:'triangle',v:.17,a:.008});tone(c,t,f*2.02,.055,{v:.05,a:.006});}
};
function play(n,o,when){if(muted||!FX[n])return;var c=ctx();if(!c)return;FX[n](c,c.currentTime+.01+(when||0),o||{});}
/* ---------- helpers ---------- */
var cl=function(x,a,b){return Math.max(a===undefined?0:a,Math.min(b===undefined?1:b,x));};
function K(t,a){if(t<=a[0][0])return a[0][1];for(var i=0;i<a.length-1;i++)if(t<=a[i+1][0]){var u=(t-a[i][0])/(a[i+1][0]-a[i][0]);u=u*u*(3-2*u);return a[i][1]+(a[i+1][1]-a[i][1])*u;}return a[a.length-1][1];}
var back=function(u){u=cl(u);var c=1.9;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2);},out=function(u){u=cl(u);return 1-Math.pow(1-u,3);},rnd=function(i){var x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x);};
var imgs={};function img(u){if(!imgs[u]){var i=new Image();i.src=u;imgs[u]=i;}return imgs[u];}
var ok=function(i){return i&&i.complete&&i.naturalWidth>0;};
function fit(cv){var d=Math.min(2,window.devicePixelRatio||1),w=cv.clientWidth||cv._w||cv.width,h=cv.clientHeight||cv._h||cv.height;if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);}var g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return{g:g,w:w,h:h};}
function frame(g,s,i,x,y,w,h){var m=img(s.u);if(!ok(m))return;var c=i%s.c,r=(i/s.c)|0;g.drawImage(m,c*s.w,r*s.h,s.w,s.h,x,y,w,h);}
/* ---------- fx shapes ---------- */
function star(g,x,y,r,a,c,n){g.save();g.translate(x,y);g.rotate(a);g.beginPath();n=n||4;for(var i=0;i<n*2;i++){var q=i%2?r*(n===4?.28:.48):r,b=i*Math.PI/n-Math.PI/2;g.lineTo(Math.cos(b)*q,Math.sin(b)*q);}g.closePath();g.fillStyle=c;g.fill();g.restore();}
function heart(g,x,y,r,c){g.save();g.translate(x,y);g.scale(r,r);g.beginPath();g.moveTo(0,.9);g.bezierCurveTo(-1.5,-.1,-.8,-1.1,0,-.35);g.bezierCurveTo(.8,-1.1,1.5,-.1,0,.9);g.fillStyle=c;g.fill();g.restore();}
function mark(g,s,x,y,r,c){g.save();g.translate(x,y);g.scale(r,r);g.font="900 100px Nunito, sans-serif";g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=22;g.strokeStyle='#FFFFFF';g.strokeText(s,0,0);g.fillStyle=c;g.fillText(s,0,0);g.restore();}
function drop(g,x,y,r){g.save();g.translate(x,y);g.beginPath();g.moveTo(0,-r*1.6);g.bezierCurveTo(r*1.3,0,r,r,0,r);g.bezierCurveTo(-r,r,-r*1.3,0,0,-r*1.6);g.fillStyle='#6FC7F2';g.fill();g.beginPath();g.arc(-r*.3,r*.2,r*.22,0,TAU);g.fillStyle='#FFFFFF';g.fill();g.restore();}
/* aura: kind, t 0..1, centre head x,y, scale s */
function aura(g,k,t,x,y,s){var i,u,a;
 if(k==='joy')for(i=0;i<12;i++){u=(t*1.4+i/12)%1;a=i*2.4;star(g,x+Math.cos(a)*s*(.55+u*.75),y+Math.sin(a)*s*(.35+u*.55),s*.085*Math.sin(u*Math.PI),a+t*4,i%3?'#FFD257':'#FFFFFF');}
 if(k==='wow'){u=back((t-.16)/.14)*(1-cl((t-.86)/.1));if(u>0.01)mark(g,'!',x+s*.78,y-s*.55,s*.0052*u,'#D2600F');for(i=0;i<8;i++){u=cl((t-.16)/.25);a=i/8*TAU+.2;if(u>0&&u<1){g.beginPath();g.moveTo(x+Math.cos(a)*s*(.85+u*.2),y+Math.sin(a)*s*(.85+u*.2));g.lineTo(x+Math.cos(a)*s*(.95+u*.45),y+Math.sin(a)*s*(.95+u*.45));g.strokeStyle='rgba(255,255,255,'+(1-u)+')';g.lineWidth=s*.035;g.lineCap='round';g.stroke();}}}
 if(k==='sad')for(i=0;i<2;i++){u=cl((t-.35-i*.28)/.28);if(u>0&&u<1)drop(g,x+(i?.34:-.34)*s,y+s*(.12+u*u*.75),s*.055*Math.min(1,u*5));}
 if(k==='think'){for(i=0;i<3;i++){u=back((t-.15-i*.09)/.12)*(1-cl((t-.88)/.08));if(u>.01){g.beginPath();g.arc(x+s*(.62+i*.14),y-s*(.50+i*.17),s*(.035+i*.022)*u,0,TAU);g.fillStyle='#FFFFFF';g.fill();}}u=back((t-.42)/.14)*(1-cl((t-.88)/.08));if(u>.01){g.beginPath();g.ellipse(x+s*1.12,y-s*1.02,s*.30*u,s*.25*u,0,0,TAU);g.fillStyle='#FFFFFF';g.fill();mark(g,'?',x+s*1.12,y-s*1.0,s*.0034*u*(1+.06*Math.sin(t*30)),'#5B4689');}}
 if(k==='brave')for(i=0;i<9;i++){a=-Math.PI/2+(i-4)*.36;u=cl((t-.2)/.2)*(1-cl((t-.85)/.12));g.save();g.translate(x,y+s*.3);g.rotate(a+Math.sin(t*TAU)*.04);g.fillStyle='rgba(255,210,87,'+.75*u+')';g.beginPath();g.moveTo(s*1.08,-s*.05);g.lineTo(s*(1.62+.12*Math.sin(t*18+i)),-s*.12);g.lineTo(s*(1.62+.12*Math.sin(t*18+i)),s*.12);g.lineTo(s*1.08,s*.05);g.fill();g.restore();}
 if(k==='love')for(i=0;i<6;i++){u=(t*1.2+i/6)%1;heart(g,x+Math.sin(i*2.1)*s*.85+Math.sin(u*6+i)*s*.06,y+s*(.35-u*1.25),s*.085*Math.sin(u*Math.PI),i%2?'#E97650':'#F39BB0');}
 if(k==='sleep')for(i=0;i<3;i++){u=((t-.5)*2.4+i/3)%1;if(t>.5&&u>0)mark(g,'Z',x+s*(.6+u*.5),y-s*(.35+u*.85),s*(.0012+.0016*u)*Math.sin(u*Math.PI),'#5B4689');}
 if(k==='wind')for(i=0;i<8;i++){u=(t*2+i/8)%1;a=(rnd(i)-.5)*2;g.beginPath();g.moveTo(x+a*s*1.5,y+s*(.2+u*1.8));g.lineTo(x+a*s*1.5,y+s*(.5+u*1.8));g.strokeStyle='rgba(255,255,255,'+.7*Math.sin(u*Math.PI)+')';g.lineWidth=s*.03;g.lineCap='round';g.stroke();}
}
/* ---------- puppet (hero faces) ---------- */
var VS='attribute vec2 p;uniform float asp;uniform vec4 A[12],B[12],E[12];uniform vec4 H,H2,R;uniform vec4 V;varying vec2 u;void main(){u=p;vec2 q=vec2(p.x*asp,p.y);vec2 o=vec2(0.);for(int i=0;i<12;i++){if(A[i].z<=0.)continue;vec2 d=q-A[i].xy;float r=length(d/A[i].zw);float w=1.-smoothstep(1.,E[i].z,r);if(w<=0.)continue;vec2 n=vec2(d.x*(1.+B[i].z),d.y*(1.+B[i].w));float c=cos(E[i].x),s=sin(E[i].x);n=vec2(c*n.x-s*n.y,s*n.x+c*n.y);n+=B[i].xy;n.y+=E[i].y*(1.-min(1.,pow(d.x/A[i].z,2.)));o+=(n-d)*w;}q+=o;float hw=1.-smoothstep(H.y-.035,H.y+.045,p.y);vec2 hd=q-H.xy;float a=H.z*hw,c=cos(a),s=sin(a);q=mix(q,H.xy+vec2(c*hd.x-s*hd.y,s*hd.x+c*hd.y)*(1.+H.w*hw),1.)+H2.xy*hw;float up=1.-q.y;q.x=R.w+(q.x-R.w)/sqrt(R.y)+R.z*up*up;q.y=1.-up*R.y-R.x;gl_Position=vec4(V.x+(q.x-R.w)*V.z*2.,V.y-(q.y-1.)*V.w*2.,0.,1.);}';
var FS='precision mediump float;uniform sampler2D C;varying vec2 u;void main(){vec4 c=texture2D(C,u);if(c.a<.004)discard;gl_FragColor=c;}';
/* rig: e:[[x,y,r],[x,y,r]] b:[[x,y],..] m:[x,y,r] r:ears n:neck(x,y) all in % of image */
var RIG={tay:{e:[[54,30.5,.053],[82,31.5,.047]],b:[[55,20.5],[84.500,22]],m:[68,41,.105,.05],r:[[39,10],[90,12]],n:[68,46],h:[64,28]},
 aya:{e:[[33,36,.048],[69,36,.048]],b:[[31,27.8],[69,28]],m:[50,44.500,.085,.045],r:[[20,12],[80,12]],n:[50,50],h:[50,36]},
 batyr:{e:[[37,19.5,.043],[66.500,19.5,.043]],b:[[37,10.8],[67.500,11.2]],m:[52,30.5,.10,.04],r:[[23,6],[76,6]],n:[52,40],h:[52,22]},
 mira:{e:[[29,30.5,.05],[54.500,31,.055]],b:[[27.500,20.8],[54.500,21.2]],m:[39.500,42.5,.095,.045],r:[[28,8],[71,14]],n:[40,48.500],h:[45,30]},
 dan:{e:[[46.500,24.5,.050],[77,24.5,.050]],b:[],m:[65,32.5,.04,.03],r:[[29,7],[85,6]],n:[62,45],h:[64,25]},
 ali:{e:[[24.500,28,.044],[54,27,.050]],b:[[22,21],[54.500,20.5]],m:[38.500,38.5,.115,.05],r:[[13,12],[63,10]],n:[42,46],h:[38,27]}};
/* старшие версии героев: 11–14 (t_) и 15–18 (y_), свои точки лица */
Object.assign(RIG,{t_arlan:{"e":[[52,11.8,0.024],[68,12,0.018]],"b":[[52,8.6],[69,8.8]],"m":[61,16.5,0.05,0.03],"r":[],"n":[58,24],"h":[55,12],"s":0.6},
 t_tay:{"e":[[41,18.6,0.03],[64,18.6,0.028]],"b":[[42,13.5],[66,14.2]],"m":[56,24.5,0.045,0.02],"r":[[24,7],[71,7]],"n":[50,28],"h":[50,16],"s":0.6},
 t_aya:{"e":[[42.5,25.5,0.032],[71,25.5,0.03]],"b":[[42,20.6],[73,20.8]],"m":[60,30.5,0.045,0.02],"r":[[26,8],[83,8]],"n":[60,35],"h":[58,22],"s":0.6},
 t_batyr:{"e":[[41,12.3,0.022],[59.5,12,0.022]],"b":[[40,8],[60,7.6]],"m":[50,19,0.055,0.02],"r":[[36,4.5],[71,4.5]],"n":[52,24],"h":[52,12],"s":0.6},
 t_mira:{"e":[[27.5,22.5,0.028],[48,22,0.029]],"b":[[25,18],[48,16.5]],"m":[38,28,0.04,0.022],"r":[[24,6],[58,13]],"n":[43,33],"h":[38,20],"s":0.6},
 t_dan:{"e":[[37.5,15.5,0.033],[62.5,15.2,0.035]],"b":[],"m":[49,19.5,0.025,0.025],"r":[[25,4],[81,4]],"n":[50,27],"h":[50,14],"s":0.6},
 t_ali:{"e":[[37,18.2,0.025],[55.5,17.4,0.027]],"b":[[36,13.6],[56,12.8]],"m":[47,25.3,0.05,0.022],"r":[[31,7],[66,7]],"n":[50,28.5],"h":[48,16],"s":0.6},
 y_arlan:{"e":[[60.5,7.8,0.017],[74,7.8,0.008]],"b":[[61,5.2]],"m":[66,12.5,0.04,0.022],"r":[],"n":[62,18],"h":[62,9],"s":0.6},
 y_tay:{"e":[[53,15.3,0.02],[68,16,0.018]],"b":[[54,12.6],[67.5,13]],"m":[62,20.8,0.035,0.015],"r":[[43,5],[70,5.5]],"n":[58,23],"h":[56,13],"s":0.6},
 y_aya:{"e":[[46,23.3,0.028],[73,23.4,0.024]],"b":[[46,19],[72.5,19.4]],"m":[61,28,0.045,0.018],"r":[[28,8],[83,8]],"n":[56,32],"h":[56,20],"s":0.6},
 y_batyr:{"e":[[37,9.8,0.018],[52.5,9.6,0.018]],"b":[[36,7.6],[52,7]],"m":[46,16,0.05,0.018],"r":[[31,4],[65,4]],"n":[48,20],"h":[48,10],"s":0.6},
 y_mira:{"e":[[33.5,17.4,0.022],[50.5,17,0.023]],"b":[[32,14.8],[50,13.8]],"m":[42,22,0.035,0.016],"r":[[31,4],[60,6]],"n":[45,25],"h":[42,15],"s":0.6},
 y_dan:{"e":[[42,12.5,0.028],[64,12.3,0.03]],"b":[],"m":[50.5,17,0.022,0.015],"r":[[31,3],[80,3]],"n":[50,21],"h":[52,11],"s":0.6},
 y_ali:{"e":[[25,14,0.018],[42,13.6,0.022]],"b":[[24,11.2],[40,11.3]],"m":[34,20.3,0.04,0.014],"r":[[20,5],[55,5]],"n":[36,22],"h":[36,13],"s":0.6}});
function rigOf(k,u){var m=/a\/([ty]_\w+)\./.exec(u);return m&&RIG[m[1]]||RIG[k];}
var sn=function(x){return Math.sin(x*TAU);};
function arc(t,a,b,h){var u=(t-a)/(b-a);return u>0&&u<1?4*h*u*(1-u):0;}
var EMO={
 idle:{d:3.2,s:[],a:'',f:function(t){return{sq:1+.010*sn(t),hr:.018*sn(t),eo:(t>.60&&t<.645)?.10:1,ear:.03*sn(t*2)};}},
 joy:{d:2.2,s:[[.10,'hop'],[.42,'land'],[.50,'hop'],[.82,'land'],[.12,'sparkle']],a:'joy',f:function(t){var h=arc(t,.10,.42,.085)+arc(t,.50,.82,.07);return{j:h,sq:K(t,[[0,1],[.08,.92],[.16,1.06],[.38,1.03],[.44,.92],[.52,.97],[.58,1.05],[.80,1.02],[.86,.94],[1,1]]),hr:.09*sn(t*1.0),eo:K(t,[[0,1],[.12,.22],[.86,.22],[1,1]]),eb:K(t,[[0,0],[.12,-.020],[.86,-.020],[1,0]]),by:K(t,[[0,0],[.12,-.016],[.86,-.014],[1,0]]),mo:K(t,[[0,0],[.12,.42],[.86,.36],[1,0]]),mw:K(t,[[0,0],[.12,.10],[.86,.10],[1,0]]),ear:.16*sn(t*3),};}},
 wow:{d:2.4,s:[[.14,'gasp'],[.17,'pop']],a:'wow',f:function(t){return{j:arc(t,.14,.34,.05),sq:K(t,[[0,1],[.10,.92],[.18,1.09],[.34,.97],[.44,1.01],[1,1]]),es:K(t,[[0,0],[.10,-.1],[.18,.24],[.84,.20],[1,0]]),eo:K(t,[[0,1],[.08,.3],[.13,.3],[.18,1.05],[1,1]]),by:K(t,[[0,0],[.10,.005],[.19,-.034],[.84,-.030],[1,0]]),mo:K(t,[[0,0],[.19,.62],[.84,.5],[1,0]]),mw:K(t,[[0,0],[.19,-.14],[.84,-.12],[1,0]]),md:.012*K(t,[[0,0],[.19,1],[.84,1],[1,0]]),ear:K(t,[[0,0],[.18,-.14],[.84,-.10],[1,0]]),hy:K(t,[[0,0],[.18,-.012],[.84,-.008],[1,0]])};}},
 sad:{d:3.6,s:[[.12,'sad']],a:'sad',f:function(t){return{sq:K(t,[[0,1],[.25,.955],[.85,.955],[1,1]]),hr:K(t,[[0,0],[.25,.10],[.55,.08],[.85,.10],[1,0]]),hy:K(t,[[0,0],[.25,.020],[.85,.020],[1,0]]),eo:K(t,[[0,1],[.22,.60],[.50,.58],[.54,.10],[.58,.58],[.86,.6],[1,1]]),by:K(t,[[0,0],[.22,-.004],[.86,-.004],[1,0]]),br:K(t,[[0,0],[.22,.30],[.86,.30],[1,0]]),mb:K(t,[[0,0],[.22,-.046],[.86,-.046],[1,0]]),mw:K(t,[[0,0],[.22,-.12],[.86,-.12],[1,0]]),mo:K(t,[[0,0],[.22,-.35],[.86,-.35],[1,0]]),ear:K(t,[[0,0],[.25,.40],[.86,.40],[1,0]])};}},
 think:{d:3.4,s:[[.14,'think'],[.43,'pop']],a:'think',f:function(t){return{hr:K(t,[[0,0],[.18,-.15],[.48,-.11],[.54,.09],[.86,.08],[1,0]]),eo:K(t,[[0,1],[.18,.70],[.46,.72],[.50,.1],[.54,1.05],[1,1]]),bl:K(t,[[0,0],[.18,-.026],[.86,-.024],[1,0]]),bR:K(t,[[0,0],[.18,.008],[.86,.008],[1,0]]),mw:K(t,[[0,0],[.18,-.26],[.86,-.22],[1,0]]),mx:K(t,[[0,0],[.18,.010],[.48,.008],[.58,-.008],[.86,-.008],[1,0]]),ear:K(t,[[0,0],[.2,.10],[.5,-.05],[1,0]]),le:K(t,[[0,0],[.2,-.03],[.5,-.02],[.58,.02],[1,0]])};}},
 brave:{d:2.8,s:[[.16,'brave']],a:'brave',f:function(t){return{sq:K(t,[[0,1],[.10,.94],[.22,1.055],[.85,1.045],[1,1]]),hy:K(t,[[0,0],[.22,-.008],[.85,-.008],[1,0]]),by:K(t,[[0,0],[.18,.013],[.86,.013],[1,0]]),br:K(t,[[0,0],[.18,-.34],[.86,-.34],[1,0]]),eo:K(t,[[0,1],[.18,.82],[.86,.82],[1,1]]),mw:K(t,[[0,0],[.18,.10],[.86,.10],[1,0]]),hr:K(t,[[0,0],[.18,-.05],[.5,.03],[.86,-.02],[1,0]]),ear:K(t,[[0,0],[.18,-.10],[.86,-.10],[1,0]])};}},
 love:{d:3.0,s:[[.12,'heart']],a:'love',f:function(t){return{hr:K(t,[[0,0],[.2,.13],[.86,.12],[1,0]]),le:K(t,[[0,0],[.2,.05],[.86,.05],[1,0]]),eo:K(t,[[0,1],[.16,.18],[.44,.18],[.52,.95],[.86,.95],[1,1]]),eb:K(t,[[0,0],[.16,-.020],[.44,-.020],[.52,0],[1,0]]),by:K(t,[[0,0],[.18,-.014],[.86,-.012],[1,0]]),br:K(t,[[0,0],[.18,.16],[.86,.16],[1,0]]),mo:K(t,[[0,0],[.18,.16],[.86,.12],[1,0]]),sq:1+.018*sn(t*3),ear:.08*sn(t*2)};}}
};
function puppet(cv,fx0){var fx=fx0;var g=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true});if(!g)return null;
 function sh(t,s){var o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o;}
 var P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,VS));g.attachShader(P,sh(g.FRAGMENT_SHADER,FS));g.bindAttribLocation(P,0,'p');g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))return null;g.useProgram(P);
 var U={},NX=130,NY=300,v=[],ix=[];['asp','A','B','E','H','H2','R','V','C'].forEach(function(n){U[n]=g.getUniformLocation(P,n);});
 for(var j=0;j<=NY;j++)for(var i=0;i<=NX;i++)v.push(i/NX,j/NY);for(j=0;j<NY;j++)for(i=0;i<NX;i++){var a=j*(NX+1)+i;ix.push(a,a+1,a+NX+1,a+1,a+NX+2,a+NX+1);}
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),g.STATIC_DRAW);
 var tx={};function tex(u){if(tx[u]!==undefined)return tx[u];tx[u]=null;var m=new Image();m.crossOrigin='anonymous';m.onload=function(){try{var t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,m);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);t.a=m.width/m.height;tx[u]=t;}catch(e){}};m.src=u;return null;}
 /* draw hero k (image u) with emotion e at time t(0..1); hs = height fraction of canvas */
 return function(k,u,e,t,hs,talk){var d=Math.min(2,window.devicePixelRatio||1),w=cv.clientWidth||cv._w,h=cv.clientHeight||cv._h;if(cv._t)fx=cv._t;if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);}
  g.viewport(0,0,cv.width,cv.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  var T=tex(u),r=rigOf(k,u),Z=r.s||1,F=EMO[e]||EMO.idle,q=F.f(t),A=[],B=[],E=[];hs=hs||.86;if(fx){var f=fit(fx);}
  if(!T)return false;var s=T.a;function pin(x,y,rx,ry,dx,dy,sx,sy,ro,be,fa){A.push(x*s/100,y/100,rx,ry);B.push(dx,dy,sx,sy);E.push(ro,be,fa,0);}
  var z=q.es||0;r.e.forEach(function(p){pin(p[0],p[1],p[2]*1.0,p[2]*1.0,0,q.eo<.5?p[2]*.18:0,z,(q.eo===undefined?1:q.eo)*(1+z)-1,0,(q.eb||0)*Z,1.75);});
  r.b.forEach(function(p,i){var o=i?q.bR:q.bl;pin(p[0],p[1],.046*Z,.018*Z,0,((q.by||0)+(o||0))*Z,0,0,(i?1:-1)*(q.br||0),0,1.9);});
  var tk=talk?Math.abs(Math.sin(talk*17))*.55:0;var m=r.m;if(m){var c=q.mb||0;pin(m[0],m[1]+1.6,m[2]*.72,m[3]*.62,(q.mx||0)*Z,(tk*.006+(q.md||0)+(c?.012:0))*Z,q.mw||0,((q.mo||0)+tk)*(Z<1?.8:1),0,c*Z,1.75);}
  r.r.forEach(function(p,i){pin(p[0],p[1]+3,.05*Z,.09*Z,0,0,0,0,(i?1:-1)*(q.ear||0),0,1.7);});
  while(A.length<48){A.push(0,0,0,0);B.push(0,0,0,0);E.push(0,0,0,0);}
  g.useProgram(P);g.uniform1f(U.asp,s);g.uniform4fv(U.A,new Float32Array(A));g.uniform4fv(U.B,new Float32Array(B));g.uniform4fv(U.E,new Float32Array(E));g.uniform4f(U.H,r.n[0]*s/100,r.n[1]/100,q.hr||0,0);g.uniform4f(U.H2,0,q.hy||0,0,0);g.uniform4f(U.R,q.j||0,q.sq||1,q.le||0,s/2);
  var foot=-1+2*.05;g.uniform4f(U.V,0,foot,hs*h/w,hs);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,T);g.uniform1i(U.C,0);g.drawElements(g.TRIANGLES,ix.length,g.UNSIGNED_SHORT,0);
  if(cv._t)f.g.drawImage(cv,0,0,f.w,f.h);if(fx&&F.a){var H=hs*h,hx=f.w/2+(r.h[0]/100-.5)*s*H+(q.le||0)*H*.5,hy=f.h*.95-(1-r.h[1]/100)*H*(q.sq||1)-(q.j||0)*H;aura(f.g,F.a,t,hx,hy,H*.24*(Z<1?.72:1));}return true;};}

/* one WebGL puppet shared by many 2D canvases */
function cast(){var S=document.createElement('canvas');S._w=S._h=10;var P=puppet(S);
 return function(cv,k,u,e,t,hs,talk){if(P){S._w=cv.clientWidth;S._h=cv.clientHeight;S._t=cv;return P(k,u,e,t,hs,talk);}
  var f=fit(cv),m=img(u);if(!ok(m))return false;var F=EMO[e]||EMO.idle,q=F.f(t),H=(hs||.86)*f.h,sq=q.sq||1,h=H*sq,w=H*m.width/m.height/Math.sqrt(sq),r=rigOf(k,u);f.g.drawImage(m,f.w/2-w/2+(q.le||0)*H*.5,f.h*.95-h-(q.j||0)*H,w,h);if(F.a)aura(f.g,F.a,t,f.w/2+(r.h[0]/100-.5)*w,f.h*.95-(1-r.h[1]/100)*h-(q.j||0)*H,H*.24);return true;};}
/* ---------- Arlan ---------- */
var MOV={idle:{n:24,l:1,f:10,s:[]},talk:{n:16,l:1,f:14,s:[[.05,'voice',{p:.72,k:1}],[.25,'voice',{p:.72,k:2}],[.45,'voice',{p:.72,k:4}],[.7,'voice',{p:.72,k:7}]]},
 wave:{n:34,f:18,s:[[.12,'whoosh'],[.30,'voice',{p:.72,k:3}],[.40,'voice',{p:.8,k:6}]]},joy:{n:32,f:20,s:[[.14,'hop'],[.36,'land'],[.5,'hop'],[.72,'land'],[.16,'sparkle']],a:'joy'},
 surprise:{n:26,f:16,s:[[.14,'gasp'],[.17,'pop']],a:'wow'},support:{n:34,f:15,s:[[.16,'heart']],a:'love'},point:{n:34,f:17,s:[[.12,'whoosh'],[.34,'pop']]},
 award:{n:40,f:19,s:[[.08,'spin'],[.44,'land'],[.46,'fanfare']],a:'joy'},takeoff:{n:36,f:18,s:[[.10,'land'],[.20,'flap'],[.52,'flap'],[.84,'flap']],a:'wind'},rest:{n:40,f:10,s:[[.12,'yawn'],[.62,'snore'],[.86,'snore']],a:'sleep'},turn:{n:36,l:1,f:9,s:[]},wings:{n:38,f:20,s:[[.05,'hop'],[.16,'flap'],[.42,'whoosh'],[.50,'land'],[.72,'sparkle']],a:'joy'}};
/* draw eagle: b = box {x,y,w} , w = width of the frame box */
/* Арлан взрослеет вместе с игроком */
var EL=null,ELM={joy:'joy',award:'joy',wings:'joy',wave:'joy',surprise:'wow',support:'love',point:'brave',takeoff:'brave',rest:'sad'};
function elder(g,k,t,b,ag,nofx){var u='a/'+(ag>1?'y':'t')+'_arlan.webp',h=b.w*497/460,W=360,H=460;if(!EL){var c=document.createElement('canvas');c._w=W;c._h=H;EL={c:c,P:puppet(c)};}
 var e=ELM[k]||'idle',tt=e==='idle'?(performance.now()/3200)%1:cl(t);if(EL.P){if(!EL.P('arlan',u,e,tt,.86,k==='talk'?performance.now()/1000:0))return false;var z=h/(H*.86),w=W*z;g.save();if(k==='turn'){g.translate(b.x+b.w/2,0);g.transform(1,0,.05*Math.sin(t*TAU),1,0,0);g.translate(-b.x-b.w/2,0);}g.drawImage(EL.c,b.x+b.w/2-w/2,b.y+h-H*z*.95,w,H*z);g.restore();}
 else{var m=img(u);if(!ok(m))return false;var w2=h*m.width/m.height;g.drawImage(m,b.x+(b.w-w2)/2,b.y,w2,h);}
 var M=MOV[k];if(M&&M.a&&M.a!=='sleep'&&!nofx&&t>0&&t<1)aura(g,M.a,t,b.x+b.w*.5,b.y+h*.14,b.w*.17);return true;}
function eagle(g,S,k,t,b,nofx){var ag=window.Game&&Game.heroAge?Game.heroAge():0;if(ag)return elder(g,k,t,b,ag,nofx);var s=S[k],m=img(s.u);if(!ok(m))return false;if(k==='turn'&&s.half){var y=((t%1)+1)%1*360,fl=y<180,an=(fl?y:360-y)/180*(s.half-1),j=Math.floor(an),e=an-j,H=b.w*s.h/s.w;g.save();if(fl){g.translate(2*b.x+b.w,0);g.scale(-1,1);}frame(g,s,j,b.x,b.y,b.w,H);if(e>.04&&j<s.half-1){g.globalAlpha=e;frame(g,s,j+1,b.x,b.y,b.w,H);}g.restore();return true;}
 var M=MOV[k],h=b.w*497/460,cw=h*s.w/s.h,p=M.l?(t%1)*M.n:cl(t)*(M.n-1),i=Math.floor(p),d=p-i;frame(g,s,i%M.n,b.x+(b.w-cw)/2,b.y,cw,h);
 if(M.a&&!nofx&&t>0&&t<1)aura(g,M.a,t,b.x+b.w*.5,b.y+h*.34,b.w*.27);return true;}
/* fire timed sounds between two moments */
function fire(list,a,b){list.forEach(function(e){if(e[0]>=a&&e[0]<b)play(e[1],e[2]);});}
/* ---------- reward ---------- */
var RT={d:8,ph:[[0,'Полёт'],[.55,'Бдум!'],[1.05,'Тряска'],[2.55,'Открытие'],[3.05,'Перо'],[4.0,'Надпись'],[4.75,'Счёт'],[5.9,'Похвала']]};
RT.s=[[.02,'fall'],[.55,'boom'],[1.08,'rattle',{k:0}],[1.58,'rattle',{k:2}],[2.02,'rattle',{k:4}],[2.45,'creak'],[2.72,'burst'],[3.0,'fanfare'],[3.35,'whoosh',{d:.5}],[3.75,'sparkle',{n:6}],[5.88,'ding'],[6.0,'hop'],[6.25,'pop',{f:420}],[7.0,'heart'],[7.25,'pop',{f:640}]];
for(var q=0;q<8;q++)RT.s.push([4.02+q*.075,'letter',{k:q}]);for(q=0;q<20;q++)RT.s.push([4.80+q*.05,'coin',{k:q}]);
RT.s.sort(function(a,b){return a[0]-b[0];});
function txt(g,s,x,y,z,c,o,lw,al){g.font="900 "+z+"px Nunito, sans-serif";g.textAlign=al||'center';g.textBaseline='middle';g.lineJoin='round';if(o){g.lineWidth=lw;g.strokeStyle=o;g.strokeText(s,x,y);}g.fillStyle=c;g.fillText(s,x,y);}
function reward(g,w,h,t,A){var ph=w<700,U=ph?w/390:h/810,cx=ph?w/2:w*.52,fl=ph?h*.588:h*.715,cw=(ph?285:470)*U,ch=cw*520/560,i,u,a,b=img(A.bg);
 var sh=0;[[.55,16,.45],[2.72,9,.4]].forEach(function(q){var v=(t-q[0])/q[2];if(v>0&&v<1)sh+=q[1]*(1-v)*(1-v);});sh*=U;var sx=Math.sin(t*95)*sh,sy=Math.cos(t*83)*sh;
 g.save();if(ok(b)){var r=Math.max(w/b.width,h/b.height)*1.12;g.drawImage(b,w/2-b.width*r/2+sx*.5,h/2-b.height*r/2+sy*.5,b.width*r,b.height*r);}else{g.fillStyle='#2B1F5C';g.fillRect(0,0,w,h);}
 var op=cl((t-2.6)/.4),dk=.42-.22*op;g.fillStyle='rgba(20,14,60,'+dk+')';g.fillRect(0,0,w,h);g.translate(sx,sy);
 var fy=fl-ch*.62;/* light source */
 if(op>0){var gr=g.createRadialGradient(cx,fy,0,cx,fy,U*560);gr.addColorStop(0,'rgba(255,226,130,'+.85*op+')');gr.addColorStop(.35,'rgba(255,190,80,'+.34*op+')');gr.addColorStop(1,'rgba(255,190,80,0)');g.fillStyle=gr;g.fillRect(-20,-20,w+40,h+40);
  for(i=0;i<14;i++){a=i*TAU/14+t*.16;var R=U*760*out((t-2.65)/.6);g.beginPath();g.moveTo(cx,fy);g.lineTo(cx+Math.cos(a-.085)*R,fy+Math.sin(a-.085)*R);g.lineTo(cx+Math.cos(a+.085)*R,fy+Math.sin(a+.085)*R);var g3=g.createRadialGradient(cx,fy,0,cx,fy,Math.max(R,1));g3.addColorStop(0,'rgba(255,236,165,'+.55*op+')');g3.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=g3;g.fill();}}
 /* pedestal + shadow */
 g.beginPath();g.ellipse(cx,fl,U*(ph?170:285),U*(ph?30:46),0,0,TAU);g.fillStyle='#2A1A5E';g.fill();g.lineWidth=5*U;g.strokeStyle='#E7B64E';g.stroke();g.beginPath();g.ellipse(cx,fl-U*4,U*(ph?145:250),U*(ph?22:36),0,0,TAU);g.fillStyle='#5B3FA0';g.fill();
 /* chest */
 var fallu=cl(t/.55),y0=t<.55?-(1-fallu*fallu)*h*.9:0,sq=1,rot=0,fr=0;
 if(t<.55)sq=1+.12*fallu;else if(t<1.05){u=(t-.55)/.5;sq=1-.30*Math.cos(u*Math.PI*3)*Math.pow(1-u,2);y0=-Math.max(0,Math.sin(u*Math.PI))*18*U*(1-u);}
 [[1.08,1],[1.58,1.5],[2.02,2.2]].forEach(function(q){u=(t-q[0])/.34;if(u>0&&u<1){rot+=Math.sin(u*TAU*3)*.045*q[1]*(1-u);y0-=Math.abs(Math.sin(u*Math.PI*3))*9*q[1]*U;fr=u<.8?[1,3,2,3,1][Math.floor(u*5)]:0;}});
 if(t>=2.38&&t<2.6){sq=K(t,[[2.38,1],[2.55,.80],[2.6,.86]]);}
 if(t>=2.6){sq=K(t,[[2.6,.86],[2.74,1.20],[2.92,.94],[3.08,1.03],[3.22,1]]);fr=t<2.64?4:t<2.69?5:t<2.75?6:t<2.86?7:t<2.98?8:9;}
 u=cl((fallu)*1);g.beginPath();g.ellipse(cx,fl-2*U,cw*.42*u,18*U*u,0,0,TAU);g.fillStyle='rgba(15,8,40,.45)';g.fill();
 if(t>0||A.still){var gw=K(t,[[1.0,0],[2.4,.55],[2.6,.8],[3,0]]);if(gw>0){var g4=g.createRadialGradient(cx,fl-ch*.45,0,cx,fl-ch*.45,cw*.75);g4.addColorStop(0,'rgba(255,214,110,'+gw+')');g4.addColorStop(1,'rgba(255,214,110,0)');g.fillStyle=g4;g.fillRect(cx-cw,fl-ch*1.4,cw*2,ch*2);}
  g.save();g.translate(cx,fl+y0+ch*A.base);g.rotate(rot);g.scale(1/Math.sqrt(sq),sq);frame(g,A.chest,fr,-cw/2,-ch,cw,ch);g.restore();}
 /* boom dust + ring */
 u=(t-.55)/.6;if(u>0&&u<1){for(i=0;i<16;i++){a=(i%2?0:Math.PI)+(rnd(i)-.5)*.9;var ds=out(u)*U*(120+190*rnd(i+30));g.beginPath();g.arc(cx+Math.cos(a)*ds,fl+Math.sin(a)*ds*.35-U*20*rnd(i+9)*u,U*(14+22*rnd(i+5))*(1-u*.6),0,TAU);g.fillStyle='rgba(222,206,255,'+.75*(1-u)+')';g.fill();}
  g.beginPath();g.ellipse(cx,fl,out(u)*U*420,out(u)*U*88,0,0,TAU);g.lineWidth=9*U*(1-u);g.strokeStyle='rgba(255,243,207,'+(1-u)+')';g.stroke();}
 u=(t-.55)/.55;if(u>0&&u<1){g.save();g.translate(cx+(ph?0:U*310),fl-ch*(ph?1.12:.92));g.rotate(-.10);var z=back(u*3)*(u>.75?1-(u-.75)*4:1);g.scale(z,z);star(g,0,0,U*(ph?118:138),.2,'#FFF3CF',9);star(g,0,0,U*(ph?100:118),.2,'#E9603A',9);txt(g,'БДУМ!',0,0,U*(ph?42:50),'#FFFFFF','#173F50',9*U);g.restore();}
 /* flash */
 u=(t-2.70)/.35;if(u>0&&u<1){g.fillStyle='rgba(255,250,225,'+.85*(1-u)*(1-u)+')';g.fillRect(-30,-30,w+60,h+60);}
 /* sparks and coins thrown out */
 for(i=0;i<46;i++){u=(t-2.72-rnd(i)*.25)/(1.3+rnd(i+7)*.8);if(u<=0||u>=1)continue;a=-Math.PI/2+(rnd(i+50)-.5)*2.3;var v=U*(430+430*rnd(i+80)),px=cx+Math.cos(a)*v*u,py=fy+Math.sin(a)*v*u+U*760*u*u*.72,q=1-Math.pow(u,4);
  if(i%3===0){g.save();g.translate(px,py);g.scale(Math.abs(Math.cos(u*16+i))*.85+.15,1);g.beginPath();g.arc(0,0,U*13*q,0,TAU);g.fillStyle='#C98512';g.fill();g.beginPath();g.arc(0,0,U*9.5*q,0,TAU);g.fillStyle='#FFD257';g.fill();g.restore();}else star(g,px,py,U*(10+11*rnd(i+3))*q,u*7+i,['#FFFFFF','#FFD257','#F39BB0','#8FE3D8'][i%4]);}
 /* title */
 var ty=ph?h*.098:h*.115,T=(A.head||'Награда!'),fs=(ph?62:92)*U;g.font="900 "+fs+"px Nunito, sans-serif";var tw=g.measureText(T).width,x=cx-tw/2;
 for(i=0;i<8;i++){var cwid=g.measureText(T[i]).width;u=(t-4.0-i*.075)/.34;if(u>0){z=back(u);var wv=t>5?Math.sin(t*4-i*.55)*3*U:0;g.save();g.translate(x+cwid/2,ty+wv+(1-cl(u*1.4))*-40*U);g.scale(z,z);g.rotate((1-cl(u))*.5*(i%2?1:-1));txt(g,T[i],0,6*U,fs,'#4A2F86','#4A2F86',15*U);txt(g,T[i],0,0,fs,'#FFFFFF','#4A2F86',13*U);txt(g,T[i],0,0,fs,'#FFE9A8');g.restore();g.font="900 "+fs+"px Nunito, sans-serif";}x+=cwid;}
 /* feather */
 u=(t-2.80)/.95;if(u>0){var e=back(u),fh=U*(ph?212:290)*Math.min(1,.25+e*.75),fw=fh*300/480,fcy=fl-ch*.42+(( ph?h*.285:h*.36)-(fl-ch*.42))*e+Math.sin((t-3.7)*2.4)*7*U*cl(t-3.7),sp=t<3.9?(1-Math.pow(1-cl(u),3))*40:40+(t-3.9)*7,g5=g.createRadialGradient(cx,fcy,0,cx,fcy,fh*.75);g5.addColorStop(0,'rgba(255,240,180,.75)');g5.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=g5;g.fillRect(cx-fh,fcy-fh,fh*2,fh*2);frame(g,A.feather,Math.floor(sp)%20,cx-fw/2,fcy-fh/2,fw,fh);
  if(t>3.6)for(i=0;i<7;i++){var tu=(t*.55+rnd(i))%1;star(g,cx+(rnd(i+2)-.5)*fh*.95,fcy+(rnd(i+11)-.5)*fh*.95,U*17*Math.sin(tu*Math.PI),tu*2,i%2?'#FFFFFF':'#FFE79A');}}
 /* counter */
 u=(t-4.68)/.3;if(u>0){var n=Math.round((A.n||40)*cl((t-4.80)/1.0)),bp=1+.10*(t>5.8?Math.max(0,1-(t-5.8)/.25):0)+(t>4.8&&t<5.8?.025*Math.abs(Math.sin(t*63)):0);z=back(u)*bp;var bw=U*(ph?258:330),bh=U*(ph?62:78),by=fl+U*(ph?64:84);g.save();g.translate(cx,by);g.scale(z,z);function rr(o,c){g.beginPath();g.roundRect(-bw/2,-bh/2+o,bw,bh,bh*.36);g.fillStyle=c;g.fill();}rr(7*U,'#8a6114');rr(0,'#E7B64E');g.lineWidth=5*U;g.strokeStyle='#FFF3CF';g.stroke();txt(g,'+'+n+' '+(A.word||'перьев'),0,2*U,U*(ph?33:43),'#173F50');g.restore();}
 /* Arlan */
 u=cl((t-5.55)/.45);if(u>0){var ew=U*(ph?138:360),eh=ew*432/400,ex=ph?w*.07:w*.075,ey=ph?h*.955-eh:h*.985-eh;ey=ph?h*.90-eh:h*.875-eh;var off=(1-back(u))*-ew*1.1,at=(t-5.75)/2.1;if(at<=0)eagle(g,A.spr,'idle',0,{x:ex+off,y:ey,w:ew});else if(at<1)eagle(g,A.spr,'award',at,{x:ex+off,y:ey,w:ew});else eagle(g,A.spr,'award',.9999,{x:ex+off,y:ey,w:ew},1);}
 g.restore();}
/* ---------- loop ---------- */
function loop(fn){var a=0,dead=false;function f(n){if(dead)return;fn(n/1000);a=requestAnimationFrame(f);}a=requestAnimationFrame(f);return function(){dead=true;cancelAnimationFrame(a);};}
window.OrleAnim={play:play,ctx:ctx,FX:FX,mute:function(m){muted=m;},K:K,cl:cl,back:back,out:out,rnd:rnd,img:img,ok:ok,fit:fit,frame:frame,star:star,aura:aura,puppet:puppet,cast:cast,MOV:MOV,eagle:eagle,fire:fire,RT:RT,reward:reward,EMO:EMO,loop:loop,calm:function(){return window.matchMedia('(prefers-reduced-motion: reduce)').matches;}};
})();
