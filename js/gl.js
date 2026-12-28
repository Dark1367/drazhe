'use strict';
// Рендер на WebGL2 без библиотек: велюр, тени, жемчуг и фотографии тортов.
// Координаты сцены: пиксели CSS от центра экрана, x вправо, y вниз, z к зрителю.
const GL=(()=>{
const cv=document.getElementById('gl');let gl=null;
const COMMON=`#version 300 es
precision highp float;precision highp int;
uniform vec4 uCam;    // cos и sin наклона, расстояние до камеры, масштаб
uniform vec4 uScr;    // размер холста, сдвиг центра сцены
uniform vec4 uPar;    // параллакс, cos и sin крена
uniform vec3 uL,uK;   // на солнце, на софтбокс (он ходит за указателем)
uniform vec4 uM;      // время, полоса света, размер жемчуга, плотность пикселей
uniform vec3 uCol[4]; // слои велюра
uniform vec4 uFr[3];  // фронт распыления: откуда, радиус, рваность
uniform ivec2 uN;     // сколько фронтов сейчас едет, есть ли следы на велюре
vec3 proj(vec3 p){vec2 v=vec2(p.x+uPar.x*p.z,p.y*uCam.x-p.z*uCam.y+uPar.y*p.z);float k=uCam.z/(uCam.z-p.y*uCam.y-p.z*uCam.x)*uCam.w;v*=k;return vec3(v.x*uPar.z-v.y*uPar.w+uScr.z,v.x*uPar.w+v.y*uPar.z+uScr.w,k);}
vec2 unproj(vec2 s){s-=uScr.zw;s=vec2(s.x*uPar.z+s.y*uPar.w,s.y*uPar.z-s.x*uPar.w)/uCam.w;float y=s.y*uCam.z/(uCam.x*uCam.z+s.y*uCam.y);return vec2(s.x*(uCam.z-y*uCam.y)/uCam.z,y);}
vec4 clip(vec2 s){return vec4(s.x/uScr.x*2.,-s.y/uScr.y*2.,0.,1.);}
// n: пятна покрупнее, h: высота ворса, краска сначала ложится на бугорки
vec3 ground(vec2 p,float n,float h){vec3 c=uCol[0];for(int i=0;i<uN.x;i++){vec4 f=uFr[i];float u=(f.z-distance(p,f.xy)+n*f.w*.9)/f.w;c=mix(c,uCol[i+1],smoothstep(-.10,.10,u-1.+h));}return c;}
// софтбоксы стоят слева сверху, поэтому там светлее
float pool(vec2 s){return mix(1.17,.76,smoothstep(.02,1.12,length((s+vec2(.34,.40)*uScr.xy)/uScr.xy*vec2(1.,.92))));}
vec3 srgb(vec3 c){c=mix(c,.72+.28*(1.-exp(-(c-.72)/.28)),step(.72,c));return mix(c*12.92,1.055*pow(max(c,0.),vec3(.41666))-.055,step(.0031308,c));}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
const FULL=`in vec2 aQ;out vec2 vS;void main(){gl_Position=vec4(aQ,0.,1.);vS=vec2(aQ.x,-aQ.y)*uScr.xy*.5;}`;

// ---- велюр: зерно, следы пальца, тени
const GROUND=`uniform sampler2D uVel,uSh,uTr;uniform vec4 uTrA;uniform float uTile;uniform vec2 uGo;in vec2 vS;out vec4 o; // uGo: насколько велюр и следы на нём уехали вбок
void main(){vec2 p=unproj(vS),g=(p+vec2(uGo.x,0.))/uTile;vec4 t=texture(uVel,g);float h=t.r;vec2 sl=(t.gb-.5)*2.+(texture(uVel,g*2.63+.19).gb-.5)*1.1;
 float lo=textureLod(uVel,g*.11+.37,3.).r+textureLod(uVel,g*.043+.71,4.).r-1.;
 // след: где прижали, там гладко
 vec2 tu=(p+vec2(uGo.y,0.))/uTrA.xy+.5,e=uTrA.zw,gr=vec2(0.);float tr=0.;if(uN.y>0){tr=texture(uTr,tu).r;gr=vec2(texture(uTr,tu+vec2(e.x,0.)).r-texture(uTr,tu-vec2(e.x,0.)).r,texture(uTr,tu+vec2(0.,e.y)).r-texture(uTr,tu-vec2(0.,e.y)).r);}
 vec2 slope=sl*mix(.36,.11,min(1.,tr*1.3))-gr*1.5;
 vec3 n=normalize(vec3(-slope,1.));float nl=max(dot(n,uL),0.)/uL.z;
 float mist=uN.x>0?texture(uVel,g*3.1+.43).r:.5;vec3 base=ground(p,lo*1.1,clamp(h*.55+mist*.45,0.,1.));
 vec4 sh=texture(uSh,vec2(vS.x,-vS.y)/uScr.xy+.5);
 float shd=1.-sh.r*.70,ao=1.-min(1.,sh.g*1.02)*.80;
 float bar=exp(-pow((p.x+p.y*.18-uM.y)/170.,2.));
 float lit=(.36+.64*nl*shd)*pool(vS)*(.86+.21*h)*(1.+lo*.08)*(1.+.30*bar*shd);
 vec3 c=base*lit;
 // ворс чуть светится против света, в тени цвет гуще
 c+=(base*.55+.045)*pow(clamp(1.-n.z,0.,1.),1.3)*.42*shd*pool(vS);
 c*=ao;c=mix(c,c*c/(base*.9+.02),clamp(sh.r*.35+sh.g*.35,0.,.6));
 o=vec4(srgb(c)+(hash(gl_FragCoord.xy)-.5)/255.,1.);}`;

// ---- тени жемчужин. R тень от солнца, G прижатость к велюру, B тень летящих на лежащие, A теснота
// Чем выше жемчужина, тем шире и бледнее её тень. Рисовать тысячу таких пятен в полный размер дорого, а видно только их общую дымку.
// Поэтому у стола тени чёткие, а всё, что взлетело выше uPs.z, ложится в маленький холст и потом растягивается
const SHADOW_V=`in vec2 aQ;in vec4 aP;uniform vec4 uPs;out vec2 vG;flat out vec4 vP;flat out vec2 vE;
void main(){float r=aP.w,z=max(aP.z,0.),e=smoothstep(uPs.y,uPs.z,z-r);vec2 S=uL.xy/-uL.z*z,m,h;
 if(uPs.x<.5){m=aP.xy+S*.5;h=e<1.?abs(S)*.5+r*2.7+.204*z:vec2(0.);}
 else{float w=.17*z/uL.z,q=w/r;m=aP.xy+S;h=vec2(e>0.&&q*q<440.?(r+w+.5)/uL.z:0.);}
 vG=m+aQ*h;vP=aP;vE=vec2(smoothstep(.25,1.1,(aP.z-r)/(5.*uM.z)),uPs.x<.5?1.-e:e);gl_Position=h.x>0.?clip(proj(vec3(vG,0.)).xy):vec4(2.,2.,0.,1.);}`;
const SHADOW_F=`uniform vec4 uPs;in vec2 vG;flat in vec4 vP;flat in vec2 vE;out vec4 o;
float sun(vec3 d,float r){float t=dot(d,uL);if(t<=0.)return 0.;float w=.17*t+.5,q=.17*t/r;return(1.-smoothstep(r-w,r+w,length(d-uL*t)))/(1.+q*q*.55);}
void main(){vec3 d=vP.xyz-vec3(vG,0.);float r=vP.w;if(uPs.x>.5){o=vec4(sun(d,r)*vE.y);return;}float l=dot(d,d),a=r*r*max(vP.z,0.)/(l*sqrt(l)+.001);
 o=vec4(sun(d,r)*.96,clamp(a*1.05,0.,1.),vE.x*sun(d-vec3(0.,0.,7.*uM.z),r)*.9,.20*exp(-dot(d.xy,d.xy)/(r*r*5.8))*(1.-smoothstep(0.,60.,vP.z-r)))*vE.y;}`;
const HAZE_F=`uniform sampler2D uT;in vec2 vS;out vec4 o;void main(){float f=texture(uT,vec2(vS.x,-vS.y)/uScr.xy+.5).r;o=vec4(f*.96,0.,f*.9,0.);}`;
// тень торта: цилиндр, из которого вытянута мягкая полоса
const CAST_V=`in vec2 aQ;uniform vec4 uA,uB;out vec2 vG;void main(){vec2 S=uL.xy/-uL.z*(uB.x+uB.y);vec2 lo=min(uA.xy,uA.xy+S),hi=max(uA.xy,uA.xy+S);vec2 m=(lo+hi)*.5,h=(hi-lo)*.5+max(uA.z,uB.w)*1.5+60.;vG=m+aQ*h;gl_Position=clip(proj(vec3(vG,0.)).xy);}`;
const CAST_F=`uniform vec4 uA,uB;in vec2 vG;out vec4 o;void main(){vec2 S=uL.xy/-uL.z,a=uA.xy+S*uB.y,b=a+S*uB.x,ab=b-a,q=vG-a;q.y*=uA.w;ab.y*=uA.w;if(uB.w>0.){vec2 k=abs(q-ab*.5)-vec2(uA.z,uB.w)+10.;float e=length(max(k,0.))+min(max(k.x,k.y),0.)-10.,w=5.+uB.y*.30;vec2 j=abs(vG-uA.xy)-vec2(uA.z,uB.w);float n=length(max(j,0.))+min(max(j.x,j.y),0.);o=vec4((1.-smoothstep(-w,w,e))*uB.z*.85/(1.+uB.y*.0022),(1.-smoothstep(-4.,15.,n))*uB.z*exp(-uB.y*.012)*.6,0.,0.);return;}float t=clamp(dot(q,ab)/max(dot(ab,ab),1.),0.,1.),d=length(q-ab*t)-uA.z,s=5.+uB.y*.30+uB.x*.22*t+3.;
 float c=(1.-smoothstep(-s,s,d))*(1.-.30*t)*uB.z/(1.+uB.y*.0022);vec2 u=vG-uA.xy;u.y*=uA.w;float e=length(u)-uA.z,g=(1.-smoothstep(-uA.z*.10,uA.z*.34,e))*uB.z*exp(-uB.y*.012)*.72;o=vec4(c*.88,g,0.,0.);}`;

// ---- жемчуг, металл и большие шары: четырёхугольник, в котором посчитан шар
const BALL_V=`in vec2 aQ;in vec4 aP,aC,aM;out vec2 vQ,vS;out vec3 vW;flat out vec4 vP,vC,vM;flat out vec3 vG;flat out vec2 vE;
void main(){vec3 c=proj(aP.xyz);float R=max(aP.w*c.z,.01),bl=clamp((aP.z*uCam.x+aP.y*uCam.y-340.)*.016,0.,R*.42),s=(.62/uM.w+bl)/R;vE=vec2(s,smoothstep(.25,1.1,(aP.z-aP.w)/(5.*uM.z)));vQ=aQ*(1.+s*1.6);vS=c.xy+vQ*R;vP=aP;vC=aC;vM=aM;vW=aP.xyz;
 vG=ground(aP.xy,0.,.5)*pool(c.xy);gl_Position=clip(vS);}`;
const BALL_F=`uniform sampler2D uSh;in vec2 vQ,vS;in vec3 vW;flat in vec4 vP,vC,vM;flat in vec3 vG;flat in vec2 vE;out vec4 o;
float box(vec3 R,vec3 K,vec2 hs,float w){float c=dot(R,K);if(c<=.02)return 0.;vec3 X=normalize(vec3(K.z,0.,-K.x)),Y=cross(K,X);vec2 q=abs(vec2(dot(R,X),dot(R,Y))/c)-hs;return(1.-smoothstep(-w,w,q.x))*(1.-smoothstep(-w,w,q.y));}
vec3 env(vec3 R,float ro,vec3 g,vec3 pc,float dn){float z=R.z;
 vec3 sky=mix(vec3(.23,.20,.215),vec3(.74,.74,.80),smoothstep(-.02,.92,z)),low=mix(g*.62,pc*.36+g*.10,dn)*mix(.30,1.,smoothstep(-1.,-.22,z));
 vec3 c=mix(low,sky,smoothstep(-.14-ro*.5,.12+ro*.5,z));float q=(z-.10)/(.17+ro*.3);c*=1.-.62*exp(-q*q)*(1.-ro*.8);
 c+=vec3(1.,.975,.94)*box(R,uK,vec2(.40,.27),.035+ro*.85)*(3.5-2.3*ro);
 c+=vec3(.86,.93,1.)*box(R,vec3(.8156,-.10,.5699),vec2(.10,.55),.04+ro*.7)*(1.25-.6*ro);
 return c;}
void main(){float d=length(vQ),a=1.-smoothstep(1.-vE.x,1.+vE.x,d);if(a<.004)discard;vec2 q=vQ/max(d,1.);float nz=sqrt(max(0.,1.-dot(q,q)));
 vec3 n=vec3(q.x,q.y*uCam.x+nz*uCam.y,-q.y*uCam.y+nz*uCam.x),v=normalize(vec3(-(vS-uScr.zw)*.75,uCam.z)),V=vec3(v.x,v.y*uCam.x+v.z*uCam.y,-v.y*uCam.y+v.z*uCam.x);
 vec4 sh=texture(uSh,vec2(vS.x,-vS.y)/uScr.xy+.5);float el=vE.y,big=smoothstep(24.,40.,vP.w/uM.z);
 float dn=clamp((sh.a-.20)*1.75,0.,1.)*(1.-.62*el)*(1.-big),ao=mix(1.,smoothstep(-.32,.74,n.z),dn*.94),key=1.-sh.b*.66*(1.-el)*(1.-big);
 vec3 al=vC.rgb,g=vG,pc=vec3(.80,.60,.56);float m=vC.a,ro=vM.x,lu=vM.y,nv=max(dot(n,V),0.),nl=dot(n,uL),kd=clamp((nl+.20)/1.20,0.,1.);
 vec3 amb=mix(g*.80,vec3(.60,.585,.605),smoothstep(-.10,1.,n.z*.5+.5));amb=mix(amb,pc*.42,dn*.45*(1.-n.z));
 vec3 dif=al*(vec3(1.03,.985,.94)*kd*key*.72+amb*.56)*ao;
 float f=pow(1.-nv,5.);vec3 R=reflect(-V,n),e=env(R,ro,g,pc,dn),H=normalize(uK+V);float nh=max(dot(n,H),0.);
 // полоса света едет над столом: на каждом шаре своя дуга
 float b=atan(R.x,max(R.z,.02))-atan((uM.y-vW.x-vW.y*.18)/330.),bar=exp(-b*b*150.)*smoothstep(.02,.36,R.z);e+=vec3(1.,.975,.93)*bar*3.4;
 // перламутр: широкий мягкий блик и лёгкий перелив к краю
 vec3 ir=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+nv*1.15+vM.w*.35));
 vec3 c1=dif*(1.+(ir-.5)*.17*lu)+e*(.075+.70*f)*mix(ao,1.,.35)*mix(1.,key,.6)+vec3(1.,.965,.92)*pow(nh,10.)*.17*lu*key+(ir-.45)*.05*lu*(1.-nv)*al;
 vec3 c2=e*mix(al,vec3(1.),f*.7)*mix(.34,1.,ao)*mix(1.,key,.5)+al*(kd*.16+.05)*ao*smoothstep(.10,.34,ro)+al*pow(nh,mix(60.,7.,ro))*ro*1.5*key;
 // у больших шаров тёплый край от соседей и тень снизу
 vec3 c=mix(c1,c2,m)*mix(1.,.86+.14*smoothstep(-.9,.1,n.z),big);
 c+=al*vM.z+vec3(1.,.96,.88)*vM.z*pow(nh,40.)*3.;
 o=vec4(srgb(c)*a,a);}`;

// ---- фотография торта: стоит на велюре вертикально
const CAKE_V=`in vec2 aQ;uniform vec4 uA,uB,uC;out vec2 vT;out vec2 vS;void main(){vec3 c=proj(vec3(uA.xyz));vec2 u=aQ*.5+.5;vT=vec2(uC.z>.5?1.-u.x:u.x,u.y);vec2 q=(u-uB.xy)*uB.zw*c.z*vec2(2.-uA.w,uA.w);float s=sin(uC.x),k=cos(uC.x);vS=c.xy+vec2(q.x*k-q.y*s,q.x*s+q.y*k);gl_Position=clip(vS);}`;
const CAKE_F=`uniform sampler2D uT;uniform vec4 uB,uC;in vec2 vT,vS;out vec4 o;void main(){vec4 t=texture(uT,vT,-.4);if(uC.w>0.){vec2 q=abs(vT-.5)*uB.zw-uB.zw*.5+uC.w;float e=length(max(q,0.))+min(max(q.x,q.y),0.)-uC.w;t*=1.-smoothstep(-.8,.4,e);}if(t.a<.004)discard;float b=(vS.x+vS.y*.18-uM.y)/70.;t.rgb+=t.a*(.12+t.rgb*.35)*exp(-b*b)*.30;t.rgb=min(vec3(t.a),t.rgb*vec3(1.09,1.065,1.055))*(uC.w>0.?1.:mix(.80,1.,smoothstep(1.02,.86,vT.y)));o=t*uC.y;}`;

// ---- след руки и искры
const STROKE_V=`in vec2 aQ;uniform vec4 uA,uTrA;uniform float uR;out vec2 vG;void main(){vec2 lo=min(uA.xy,uA.zw)-uR,hi=max(uA.xy,uA.zw)+uR;vG=mix(lo,hi,aQ*.5+.5);gl_Position=vec4(vG/uTrA.xy*2.,0.,1.);}`;
const STROKE_F=`uniform vec4 uA;uniform float uR,uV;in vec2 vG;out vec4 o;void main(){vec2 b=uA.zw-uA.xy,q=vG-uA.xy;float t=clamp(dot(q,b)/max(dot(b,b),.01),0.,1.),d=length(q-b*t)/uR;float s=max(0.,1.-d*d);o=vec4(s*s*(3.-2.*s)*uV);}`;
const FLAT_F=`uniform vec4 uA;out vec4 o;void main(){o=uA;}`;
const STAR_V=`in vec2 aQ;in vec4 aP;out vec2 vQ;flat out float vA;void main(){vec3 c=proj(aP.xyz);vQ=aQ;vA=aP.w;gl_Position=clip(c.xy+aQ*(6.+22.*aP.w)*uM.z);}`;
const STAR_F=`in vec2 vQ;flat in float vA;out vec4 o;void main(){vec2 q=abs(vQ);float d=length(vQ),s=exp(-q.x*26.)*exp(-q.y*3.4)+exp(-q.y*26.)*exp(-q.x*3.4)+exp(-d*d*42.)*1.1;s*=(1.-smoothstep(.55,1.,d))*vA;o=vec4(vec3(1.,.97,.90)*s,0.);}`;

let P={},quad,inst,star,buf=null,sh=null,hz=null,tr=null,W=1,H=1,dpr=1,ok=false;const tex={},raf=()=>new Promise(requestAnimationFrame);
const ATTR={aQ:0,aP:1,aC:2,aM:3};
function link(v,f){const p=gl.createProgram(),s=[];for(const[t,q]of[[gl.VERTEX_SHADER,COMMON+v],[gl.FRAGMENT_SHADER,COMMON+f]]){const h=gl.createShader(t);gl.shaderSource(h,q);gl.compileShader(h);gl.attachShader(p,h);s.push(h)}
  for(const k in ATTR)gl.bindAttribLocation(p,ATTR[k],k);gl.linkProgram(p);return{p,s,u:{}}}
function check({p,s,u}){if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error((gl.getProgramInfoLog(p)||'')+s.map(h=>gl.getShaderInfoLog(h)||'').join(''));
  const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]=gl.getUniformLocation(p,a.name)}}
function target(w,h,fmt){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,fmt,w,h);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return{t,f,w,h}}
const drop=t=>{if(t){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.f)}};
function setup(){
  const all={ground:[FULL,GROUND],shadow:[SHADOW_V,SHADOW_F],haze:[FULL,HAZE_F],cast:[CAST_V,CAST_F],ball:[BALL_V,BALL_F],cake:[CAKE_V,CAKE_F],stroke:[STROKE_V,STROKE_F],flat:[`in vec2 aQ;void main(){gl_Position=vec4(aQ,0.,1.);}`,FLAT_F],star:[STAR_V,STAR_F]};
  P={};for(const k in all)P[k]=link(...all[k]);
  quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  inst=gl.createBuffer();star=gl.createBuffer();buf=null;for(let i=1;i<4;i++)gl.vertexAttribDivisor(i,1);
  gl.disable(gl.DEPTH_TEST);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)}
async function init(){
  gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!gl)return false;
  try{setup();const x=gl.getExtension('KHR_parallel_shader_compile');if(x)for(let n=0;n<600&&Object.values(P).some(q=>!gl.getProgramParameter(q.p,x.COMPLETION_STATUS_KHR));n++)await raf();for(const k in P)check(P[k])}catch(e){console.error(e);return false}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false});
  cv.addEventListener('webglcontextrestored',()=>{sh=hz=tr=null;setup();for(const k in P)check(P[k]);for(const k in tex)if(tex[k].t){tex[k].t=null;up(k)}ok=true;resize(W,H,dpr);api.dirty=true});
  return ok=true}
// Первый кадр каждой программы видеокарта готовит дольше всего. Проходим их все до показа, пока холст невидим, и ждём, когда она закончит
async function warm(S){if(!ok)return;const d=new Float32Array(24);d.set([0,0,2,2,1,1,1,0,.1,1,0,.5]);d.set([4,0,90,2,1,1,1,0,.1,1,0,.5],12);
  draw(S,d,2,[{img:'velour',x:0,y:0,z:0,sq:1,ax:.5,ay:.5,w:4,h:4,al:.01,rx:3,tall:2,at:1}],[0,0,1,.01],[[0,0,1,1,3,0]],1);
  const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();for(let n=0;n<45;n++){await raf();if(gl.getSyncParameter(f,gl.SYNC_STATUS)===gl.SIGNALED)break}gl.deleteSync(f)}
// Картинки берём через fetch: так их можно положить в текстуру в любой рамке. o.wait придерживает расшифровку до спокойного кадра,
// decode подменяет main.js, чтобы она шла в отдельном потоке
const plain=async(url,o,wait)=>{const r=await fetch(url);if(!r.ok)throw 0;const b=await r.blob();await wait?.();return createImageBitmap(b,o)};
async function load(k,url,o={}){let im;try{im=await(o.mask?plain:api.decode)(url,{premultiplyAlpha:o.mask?'none':'premultiply',colorSpaceConversion:'none'},o.wait)}catch(e){im=new Image;im.src=url;await im.decode()}
  tex[k]={im,o,t:null,use:performance.now(),bmp:!(im instanceof HTMLImageElement)};if(ok&&o.mask)up(k)}
function up(k){const T=tex[k],o=T.o;T.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,T.t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!T.bmp&&!o.mask);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,T.im);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);
  const w=o.mask?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x&&o.mask)gl.texParameterf(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,4)}
// оставляет в памяти нужные картинки и ещё несколько последних
function trim(keep,max){const old=Object.keys(tex).filter(k=>k!=='velour'&&tex[k].t&&!keep.has(k)).sort((a,b)=>tex[a].use-tex[b].use);while(old.length>max){const k=old.shift(),T=tex[k];if(T.t)gl.deleteTexture(T.t);T.im?.close?.();delete tex[k]}}
function resize(w,h,d){W=w;H=h;dpr=d;cv.width=Math.round(w*d);cv.height=Math.round(h*d);if(!ok)return;const s=Math.min(d,1.25);drop(sh);drop(hz);drop(tr);sh=target(Math.round(w*s),Math.round(h*s),gl.RGBA8);hz=target(Math.ceil(w/3),Math.ceil(h/3),gl.R8);tr=target(Math.round(w*.4),Math.round(h*.4),gl.R8);gl.bindTexture(gl.TEXTURE_2D,tr.t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);api.trail=[w*1.6,h*1.6]}
function use(k,S){const q=P[k];gl.useProgram(q.p);const u=q.u;
  if(u.uCam)gl.uniform4f(u.uCam,Math.cos(S.cam.a),Math.sin(S.cam.a),S.cam.d,S.cam.k);if(u.uScr)gl.uniform4f(u.uScr,W,H,S.cam.x,S.cam.y);if(u.uPar)gl.uniform4f(u.uPar,S.par[0],S.par[1],Math.cos(S.cam.r),Math.sin(S.cam.r));
  if(u.uL)gl.uniform3fv(u.uL,S.sun);if(u.uK)gl.uniform3fv(u.uK,S.key);if(u.uM)gl.uniform4f(u.uM,S.time,S.sweep,S.U,dpr);if(u.uCol)gl.uniform3fv(u.uCol,S.col);if(u.uFr)gl.uniform4fv(u.uFr,S.front);if(u.uN)gl.uniform2i(u.uN,S.fronts,S.trail?1:0);if(u.uTrA)gl.uniform4f(u.uTrA,api.trail[0],api.trail[1],1/tr.w,1/tr.h);return u}
const bind=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)};
function rows(from){gl.bindBuffer(gl.ARRAY_BUFFER,inst);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i+1);gl.vertexAttribPointer(i+1,4,gl.FLOAT,false,48,from*48+i*16)}}
const lone=()=>{for(let i=1;i<4;i++)gl.disableVertexAttribArray(i)};
// высоты над столом, между которыми чёткая тень сменяется дымкой
const LOW=14,HIGH=26;
// S: камера, свет, цвета; data: шары по 12 чисел, от дальних к ближним; cakes: торты с местом в этом порядке
function draw(S,data,n,cakes,stars,strokes,fade){if(!ok)return;let u;
  // след руки
  gl.bindFramebuffer(gl.FRAMEBUFFER,tr.f);gl.viewport(0,0,tr.w,tr.h);gl.enable(gl.BLEND);lone();
  if(fade>0){gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT);gl.blendFunc(gl.ONE,gl.ONE);u=use('flat',S);gl.uniform4f(u.uA,fade/255,0,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  if(strokes.length){gl.blendEquation(gl.MAX);u=use('stroke',S);for(const s of strokes){const w=api.trail[0],m=(s[0]+s[2])/2+S.shift,o=S.shift-Math.round(m/w)*w,x=m-Math.round(m/w)*w,far=Math.abs(s[2]-s[0])/2+s[4];gl.uniform1f(u.uR,s[4]);gl.uniform1f(u.uV,s[5]);
    // холст следов замкнут в кольцо, поэтому у шва рисуем дважды
    for(const e of Math.abs(x)+far>w/2?[0,-Math.sign(x)*w]:[0]){gl.uniform4f(u.uA,s[0]+o+e,s[1],s[2]+o+e,s[3]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}}
  // тени
  gl.blendEquation(gl.FUNC_ADD);gl.bindBuffer(gl.ARRAY_BUFFER,inst);if(!buf||buf<data.byteLength){buf=data.byteLength;gl.bufferData(gl.ARRAY_BUFFER,buf,gl.DYNAMIC_DRAW)}gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,n*12);
  gl.clearColor(0,0,0,0);gl.blendFuncSeparate(gl.ONE_MINUS_DST_COLOR,gl.ONE,gl.ONE,gl.ONE);
  let high=false;for(let i=0;i<n;i++)if(data[i*12+2]-data[i*12+3]>LOW){high=true;break}
  if(high){gl.bindFramebuffer(gl.FRAMEBUFFER,hz.f);gl.viewport(0,0,hz.w,hz.h);gl.clear(gl.COLOR_BUFFER_BIT);u=use('shadow',S);gl.uniform4f(u.uPs,1,LOW,HIGH,0);rows(0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);lone()}
  gl.bindFramebuffer(gl.FRAMEBUFFER,sh.f);gl.viewport(0,0,sh.w,sh.h);gl.clear(gl.COLOR_BUFFER_BIT);
  u=use('shadow',S);gl.uniform4f(u.uPs,0,LOW,HIGH,0);rows(0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);lone();
  if(high){u=use('haze',S);bind(0,hz.t);gl.uniform1i(u.uT,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  if(cakes.length){u=use('cast',S);for(const c of cakes)if(c.al>0&&c.rx){gl.uniform4f(u.uA,c.x,c.y,c.rx,c.ry||1);gl.uniform4f(u.uB,c.tall,c.z,c.al,c.hh||0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}
  // велюр
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.disable(gl.BLEND);u=use('ground',S);bind(0,tex.velour.t);bind(1,sh.t);bind(2,tr.t);gl.uniform1i(u.uVel,0);gl.uniform1i(u.uSh,1);gl.uniform1i(u.uTr,2);gl.uniform1f(u.uTile,S.tile);gl.uniform2f(u.uGo,S.shift,S.shift);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  // шары и торты по порядку
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);let at=0;
  const balls=to=>{if(to>at){const u=use('ball',S);gl.uniform1i(u.uSh,1);rows(at);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,to-at);lone();at=to}};
  for(const c of cakes){balls(c.at);const T=tex[c.img];if(!T||!T.t||c.al<=0)continue;u=use('cake',S);bind(0,T.t);gl.uniform1i(u.uT,0);gl.uniform4f(u.uA,c.x,c.y,c.z,c.sq);gl.uniform4f(u.uB,c.ax,c.ay,c.w,c.h);gl.uniform4f(u.uC,c.rot||0,c.al,c.flip?1:0,c.card||0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  balls(n);
  if(stars.length){gl.blendFunc(gl.ONE,gl.ONE);use('star',S);gl.bindBuffer(gl.ARRAY_BUFFER,star);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(stars),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,0,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,stars.length/4);lone()}
}
const api={init,warm,load,put:up,decode:plain,trim,resize,draw,tex,trail:[1,1],dirty:false,get ok(){return ok},cv};return api})();
