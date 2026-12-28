'use strict';
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement,body=document.body;
const STEP=location.search.includes('step');
// calm: без перелётов, сразу готовая картинка. weak: видеокарта не тянет, тогда calm включается сам
let calm=matchMedia('(prefers-reduced-motion:reduce)').matches,weak=false;
const RED='#c40d1e',PINK='#f0b9be',SKY='#a5c0e4',WINE='#56091a';
const AGE=0,CAKE=1,TASTE=2,GUESTS=3,MAKER=4,DATE=5,ORDER=6,LAST=6;
const plural=(n,[a,b,c])=>{const m=n%100,k=n%10;return m>10&&m<20?c:k===1?a:k>1&&k<5?b:c},years=n=>n?`${n} ${plural(n,['год','года','лет'])}`:'без цифры',guestsOf=n=>`${n} ${plural(n,['гость','гостя','гостей'])}`;
const rub=n=>n.toLocaleString('ru-RU').replace(/\s/g,' ')+' ₽',kilos=g=>(Math.round(g*CFG.grams/100)/10).toString().replace('.',',')+' кг',cost=g=>Math.round(g*CFG.grams/1000*CFG.price/10)*10;
const MON=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],OF=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'],IN=['январе','феврале','марте','апреле','мае','июне','июле','августе','сентябре','октябре','ноябре','декабре'],DAY=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
const dateOf=d=>`${d.getDate()} ${OF[d.getMonth()]}`;

// ---------- заказ
const st={age:7,work:0,taste:0,guests:12,date:null,got:[],idea:'',wish:'',who:'',contact:'',sent:false};
// work и taste равны -1, когда гость описывает своё
const MINE={own:true,title:'Свой вариант',nav:'свой вариант',velour:PINK,...CFG.own?.cake},MYTASTE={own:true,name:'Свой вкус',nav:'свой вкус',dot:'#fff',...CFG.own?.taste};
const item=k=>k<0?MINE:CFG.works[k],flavour=k=>k<0?MYTASTE:CFG.tastes[k],now=()=>item(st.work),taste=()=>flavour(st.taste);
const short=t=>t.length>34?t.slice(0,32).replace(/[\s,.]+\S*$/,'')+'…':t;
const keep=()=>{try{const{who,contact,sent,...o}=st;localStorage.setItem('drazhe',JSON.stringify(o))}catch(e){}window.claude?.hot?.snapshot(()=>({st,cur}))};
const recall=d=>{try{const o=d?.st||JSON.parse(localStorage.getItem('drazhe')||'null');if(o)for(const k in st)if(o[k]!==undefined)st[k]=o[k]}catch(e){}st.sent=false;st.got=Array.isArray(st.got)?st.got:[];st.work=clamp(st.work|0,-1,CFG.works.length-1);st.taste=clamp(st.taste|0,-1,CFG.tastes.length-1);st.age=clamp(st.age|0,0,99);st.guests=clamp(st.guests|0,4,60)};
const got=i=>{if(i<0)return;if(!st.got.includes(i))st.got.push(i);nav();keep()};

// ---------- экран
let W=1,H=1,CH=1,cur=-1,clock=0,ready=false,D=1600;const L={keep:[],balls:[]};
const S={cam:{a:0,k:1,d:1600,x:0,y:0,r:0},par:[0,0],sun:[-.504,-.458,.733],key:[-.50,-.46,.73],time:0,sweep:-1e5,U:1,col:new Float32Array(12),front:new Float32Array(12),tile:560,grid:new Float32Array(4),dimples:new Float32Array(42),fronts:0,trail:false};
const camera=(a,k=1)=>{const c=Math.cos(a),s=Math.sin(a);return{a,k,un(x,y){x/=k;y/=k;const q=y*D/(c*D+y*s);return[x*(D-q*s)/D,q]},pr(x,y,z=0){const q=D/(D-y*s-z*c)*k;return[x*q,(y*c-z*s)*q,q]}}};
function layout(){
  W=Math.max(320,root.clientWidth);H=$('#app').clientHeight;CH=GL.cv.clientHeight||H;const tall=L.tall=W/H<.95;D=clamp(H*1.78,1150,2600);S.cam.d=D;S.cam.y=(H-CH)/2;L.W=W;L.H=H;L.cw=W;L.cy1=CH-H/2;L.cam=camera(0);fit(AGE);
  const q=Shapes.glyphs()['7'],h=tall?L.stage.h*.94:L.stage.h,a7=q.area*(h/71)**2;L.U=S.U=clamp(Math.sqrt(1.30*a7/(.82*P.unit)),.46,1.9);P.scale(L.U);S.tile=470*clamp(L.U,.72,1.5);
  const col=Math.min(W*.41,660)+Math.max(20,W*.05)+18;
  L.keep=tall?[[-W/2,-H/2,-W/2+150,-H/2+62],[W/2-150,-H/2,W/2,-H/2+62]]:[[-W/2,-H/2+84,-W/2+col,H/2-70],[-W/2,-H/2,-W/2+360,-H/2+84],[W/2-500,-H/2,W/2,-H/2+84],[-440,H/2-78,440,H/2]];
  L.corner=tall?null:[W/2+16*L.U,H/2+20*L.U,Math.round(250*clamp((W-860)/480,.30,1)),-1];L.heap=L.corner}
// на телефоне сцена занимает всё место над словами своей секции
function fit(i){L.sx0=-W/2-14;L.sx1=W/2+14;L.sy0=-H/2-14;if(!L.tall){L.stage={x:W*.168,y:-H*.006,w:W*.47,h:H*.70};L.unit=H;L.sy1=H/2+14;return}
  const t=62,b=clamp($$('.sc')[i].firstElementChild.getBoundingClientRect().top-12,H*.26,H*.62);L.stage={x:0,y:(t+b)/2-H/2,w:Math.min(W-40,680),h:b-t};L.unit=L.stage.h*1.26;L.sy1=b-H/2-6;L.keep[2]=[-W/2,L.sy1+4,W/2,H]}
let dpr=Math.min(devicePixelRatio||1,2);

// ---------- запас форм: соседние сцены складываются заранее, пока ничего не движется, поэтому переход не дёргается
const store=new Map(),memo=(k,f)=>{k+=`|${W}x${H}|${L.stage.h|0}`;let v=store.get(k);if(!v){if(store.size>30)store.delete(store.keys().next().value);store.set(k,v=f())}return v};
let jobs=[];const idleRun=self.requestIdleCallback?f=>requestIdleCallback(f,{timeout:900}):f=>setTimeout(f,60);let jobOn=false;
function workJobs(){if(jobOn||!jobs.length)return;jobOn=true;idleRun(()=>{jobOn=false;if(P.busy>60||P.hand.on){setTimeout(workJobs,400);return}const j=jobs.shift();if(j)ahead(j[0],j[1]);workJobs()})}
function ahead(i,f){const o={...L},k=L.keep.slice();fit(i);L.balls=Object.values(seat(i,i===CAKE?camera(tiltOf(st.work)):undefined));try{f()}catch(e){}Object.assign(L,o);L.keep=k}
// ---------- велюр: новый цвет задувается из точки, как из краскопульта
const vel={base:lin(RED),fr:[]};
function spray(hex,x=0,y=0,T=1.12,reach=0){const rgb=lin(hex),last=vel.fr.length?vel.fr[vel.fr.length-1].rgb:vel.base;if(last.every((v,i)=>Math.abs(v-rgb[i])<.002))return;
  if(calm||!T){vel.base=rgb;vel.fr=[];return}if(vel.fr.length>2){vel.base=vel.fr[0].rgb;vel.fr.shift()}vel.fr.push({rgb,x,y,t:0,T,w:clamp(W*.13,90,210),R:reach||Math.hypot(W,CH)*.5+Math.hypot(x,y)})}
function velour(dt){for(const f of vel.fr)f.t+=dt;while(vel.fr.length&&vel.fr[0].t>=vel.fr[0].T){vel.base=vel.fr[0].rgb;vel.fr.shift()}
  S.fronts=vel.fr.length;S.col.set(vel.base,0);for(let i=0;i<3;i++){const f=vel.fr[i];S.col.set(f?f.rgb:vel.base,3+i*3);const u=f?f.t/f.T:0;S.front.set(f?[f.x,f.y,-f.w*1.2+(f.R+f.w*3.2)*Math.pow(u,1.2),f.w]:[0,0,-1e5,1],i*4)}return vel.fr.length>0}

// ---------- камера
const cam={a:0,k:1,a0:0,k0:1,a1:0,k1:1,t:1,T:1,sw:0,hit:0,mx:0,my:0,tx:0,ty:0};
function look(a,k=1,T=1.35,sw=0){cam.a0=cam.a;cam.k0=cam.k;cam.a1=a;cam.k1=k;cam.t=0;cam.T=calm?.001:T;cam.sw=sw}
function lens(dt){let on=false;if(cam.t<1){cam.t=Math.min(1,cam.t+dt/cam.T);const u=cam.t,e=u*u*u*(u*(u*6-15)+10);cam.a=mix(cam.a0,cam.a1,e);cam.k=mix(cam.k0,cam.k1,e)*(1-Math.abs(cam.sw)*1.6*Math.sin(Math.PI*u)**2);S.cam.r=cam.sw*Math.sin(Math.PI*u)**2;on=true}else S.cam.r=0;
  if(cam.hit>.002){cam.hit*=Math.exp(-dt*7);on=true}else cam.hit=0;const k=1-Math.exp(-dt*5),dx=(cam.tx-cam.mx)*k,dy=(cam.ty-cam.my)*k;cam.mx+=dx;cam.my+=dy;if(Math.abs(cam.tx-cam.mx)+Math.abs(cam.ty-cam.my)>.004)on=true;
  S.cam.a=cam.a+cam.my*.016;S.cam.k=cam.k*(1+cam.hit*.012);S.par[0]=-cam.mx*.075;S.par[1]=-cam.my*.06;
  const nz=(x,y,z)=>{const l=Math.hypot(x,y,z);return[x/l,y/l,z/l]};S.sun=nz(-.55+cam.mx*.14,-.50+cam.my*.12,.80);S.key=nz(-.52+cam.mx*.42,-.47+cam.my*.34,.74);return on}
const eye=()=>{const c=Math.cos(S.cam.a),s=Math.sin(S.cam.a),k=S.cam.k;return{un(x,y){x/=k;y/=k;const q=y*D/(c*D+y*s);return[x*(D-q*s)/D,q]}}};

// ---------- торты
let cakes=[];
const lift=()=>{for(const c of cakes)if(!c.out){if(c.far){c.out=1;c.t=0;continue}if(c.t<0)c.al=0;c.out=1;c.t=0;c.z0=c.z}};
function drops(list,o={}){lift();
  list.forEach((c,i)=>cakes.push({...c,al:calm?1:0,z:calm?0:900,sq:1,t:calm?9:-(o.delay||0)-(i?.10+i*.11:0),T:c.card?.46:.40,out:0}))}
function cakeStep(dt){let on=false;for(const c of cakes){
    if(c.far){const got=GL.tex.hand?.t;if(c.out&&(calm||!got)){c.dead=1;on=true;continue}if(!got){on=on||asked.has('hand');continue}c.t+=dt;const u=clamp((c.t-(c.out?0:c.wait))/(c.out?.36:1.05),0,1),e=c.out?u*u:1-(1-u)**3;c.x=c.x1+c.far*(c.out?e:1-e)+(c.out?0:Math.sin(clock*1.1)*1.6);c.y=c.y1+(c.out?0:Math.sin(clock*.9+1)*2.2);c.al=u<=0&&!c.out?0:1;if(c.out&&u>=1)c.dead=1;on=true;continue}
    if(c.out){if(c.z0>240){c.al-=dt*10;if(c.al<=0||calm)c.dead=1;on=true;continue}c.t+=dt;const u=Math.min(1,c.t/.42);c.z=c.z0+u*u*1100;c.sq=1+.10*Math.sin(Math.min(1,u*3)*Math.PI)*(u<.33?-1:1)*(u<.33?1:0);c.al=1-smooth(.55,1,u);if(u>=1||calm)c.dead=1;on=true;continue}
    if(c.t>3)continue;if(!GL.tex[c.img]?.t){on=on||asked.has(c.img);continue}c.t+=dt;on=true;if(c.t<0){c.al=0;continue}const u=Math.min(1,c.t/c.T);c.al=smooth(0,.25,u);c.z=900*(1-u*u);if(u>=1){c.z=0;const q=c.t-c.T;c.sq=1-.085*Math.exp(-q*6.5)*Math.cos(q*23);if(!c.hit){c.hit=1;cam.hit=c.soft?.35:1;P.wave(c.x,c.y,c.soft?150:300,c.rx*(c.soft?3.4:2.6),1500);c.sq=.93}}}
  if(cakes.some(c=>c.dead))cakes=cakes.filter(c=>!c.dead);P.solids=cakes.filter(c=>!c.out&&!c.far).map(c=>c.hh?{x:c.x,y:c.y,w:c.rx+4*L.U,h:c.hh+4*L.U}:{x:c.x,y:c.y,r:c.rx+4*L.U});return on}
// Картинки берём по одной: ту, что на сцене, и соседние. Лишние видеокарта не держит
const asked=new Set,pics=w=>w.own?[]:w.card?['g/'+w.id]:w.parts.map(p=>p.img);
function bring(k){fetchPics(item(k))}
function fetchPics(w){for(const p of pics(w)){if(GL.tex[p]){GL.tex[p].use=performance.now();continue}if(asked.has(p))continue;asked.add(p);GL.load(p,`img/${p}.webp`).then(()=>{need=true;GL.trim(new Set([...pics(now()),...cakes.map(c=>c.img)]),L.tall?5:10)}).catch(()=>{}).finally(()=>asked.delete(p))}}
// цвета жемчуга под торт: [основной, второй, вместо серебра, вместо золота]
const dyes=new Map(),dye=v=>v==='gold'?GOLD:v==='silver'?SILVER:dyes.get(v)??(dyes.set(v,paint(v,0,.08,.9)),dyes.get(v)),satin=v=>{const k='~'+v;if(!dyes.has(k))dyes.set(k,paint(v,.60,.34,.55));return dyes.get(k)};
function dyeForm(f,w){if(!w.pearls)return f;const a=w.pearls.map(dye),b=(w.accent||w.pearls).map(dye);for(let i=0;i<P.n;i++)f.c[i]=(f.kind[i]<2&&f.zone[i]===1?b:a)[P.own[i]];return f}
const tiltOf=k=>(item(k).tilt||0)*Math.PI/180;
// собирает работу k: где стоят торты и какой узор вокруг них
const work=k=>memo('w'+k,()=>build(item(k),5+k)),cutOf=k=>memo('c'+k,()=>build(flavour(k).cut,40+k));
function build(w,seed){const a=(w.tilt||0)*Math.PI/180,c=camera(a),s=L.stage;
  if(w.own){const q=L.tall?Math.min(s.w*.80,s.h*.92):Math.min(s.w*.80,H*.62);return{list:[],a:0,f:Shapes.sketch(L,s.x-(L.tall?0:W*.02),s.y+(L.tall?4:6),q),c:camera(0),x:s.x,y:s.y,r:q*.5}}
  // фото без вырезки ложится на велюр карточкой
  let parts=w.parts,un=L.unit;if(w.card){const[pw,ph]=w.card,z=Math.min(s.w*(L.tall?.84:.78)/pw,s.h*(L.tall?.80:.84)/ph);un=1;parts=[{img:'g/'+w.id,px:w.card,h:ph*z,ground:[.5,.5]}]}
  else{const wide=Math.max(...parts.map(p=>2*Math.abs(p.at?.[0]||0)+p.h*p.px[0]/p.px[1]));un=Math.min(un*(L.tall?1:.96),s.w*(L.tall?.90:.80)/wide)}
  const lie=L.tall?4:14,aside=L.tall?0:W*(.018+(w.dx||0)),list=parts.map(p=>{const h=p.h*un,wd=h*p.px[0]/p.px[1],g=p.ground||[.5,.90],sx=s.x+aside+(p.at?.[0]||0)*un+(g[0]-.5)*wd,sy=s.y+lie+(p.dy||0)*un+(p.at?.[1]||0)*un+(g[1]-.5)*h,[x,y]=c.un(sx,sy),q=c.pr(x,y)[2];
    return{img:p.img,sx,sy,wd,h0:h,x,y,w:wd/q,h:h/q,ax:g[0],ay:g[1],rx:(p.wide||.86)*wd/q*.5,tall:(p.tall??.55)*h/q,flip:p.flip,soft:!!p.at,...(w.card?{rx:wd/2,hh:h/2,tall:7,card:Math.min(26,wd*.05)}:{})}});
  const m=list[0],U=L.U,ground=(u,v)=>c.un(m.sx+(u-m.ax)*m.wd,m.sy+(v-m.ay)*m.h0),six=w.floor==='six',poly=w.card?[[0,0],[1,0],[1,1],[0,1]].map(p=>ground(...p)):w.outline?.map(p=>ground(...p)),cx=six?c.un(s.x,s.y+.02*un)[0]:m.x,cy=six?c.un(s.x,s.y+.02*un)[1]:m.y;
  const o={kind:w.card?'contour':w.floor||'ring',x:cx,y:cy,r:six?s.w*.40:m.rx,band:(w.band||(w.card?30:six?24:58))*U*(L.tall?.86:1),wide:L.tall?1.84:2.02,poly,planets:w.planets||[],at:list.map(p=>[p.x,p.y,p.rx*1.04]),upper:six?.2:.32,strays:150,seed,solid:list.map(p=>p.hh?[p.x,p.y,p.rx,p.hh]:[p.x,p.y,p.rx]),near:list.slice(1).map(p=>[p.x,p.y,p.rx+9*U]),keep:w.marks?.length&&!L.tall?[[m.sx+(1-m.ax)*m.wd+6,m.sy-m.ay*m.h0,W/2,m.sy+(.86-m.ay)*m.h0]]:[]};
  L.cam=c;const f=dyeForm(Shapes.floor(L,o),w);L.cam=camera(0);return{list,a,f,c,x:o.x,y:o.y,r:o.r}}

// ---------- шары
const ball={gold:new Ball(66,SATIN),blue:new Ball(150,BLUE),lilac:new Ball(54,LILAC),pin:new Ball(20,SILVER)};
const balls=[ball.gold,ball.blue,ball.lilac,ball.pin];
// места шаров по сценам в долях половины экрана и радиус
const ASIDE=7,SEAT={big:[{blue:[.925,.90,150],lilac:[.955,.40,54],pin:[.80,.555,20]},{blue:[.985,.90,118],lilac:[1.0,.06,50],pin:[.84,.90,20]},{blue:[.965,.93,140],lilac:[.99,-.66,66],pin:[.80,.86,22]},{blue:[.99,.96,120],lilac:[.955,-.52,70],pin:[.86,.70,19]},{blue:[.955,.92,128],lilac:[.10,-1.0,54],pin:[.76,.90,22]},{blue:[-.965,.98,96],lilac:[.995,-.86,60],pin:[-.80,1.0,30]},{blue:[.95,.92,134],lilac:[.985,.30,52],pin:[.78,.95,24]},{blue:[1.03,1.0,92],lilac:[.985,-.74,52],pin:[.80,.97,20]}],
  small:[{blue:[1.03,.84,54],lilac:[.95,.44,22],pin:[.72,1.02,11]},{blue:[1.02,.78,46],lilac:[-.98,.62,30],pin:[.80,1.0,10]},{blue:[1.03,.92,50],lilac:[-1.0,.80,28],pin:[.90,.44,10]},{blue:[1.04,.92,48],lilac:[-1.0,.10,28],pin:[-.90,.62,10]},{blue:[.98,.94,54],lilac:[-.98,-.30,28],pin:[.74,1.0,11]},{blue:[1.34,1.2,40],lilac:[-1.3,1.1,26],pin:[1.2,.2,10]},{blue:[1.06,.86,40],lilac:[-1.04,.52,24],pin:[.88,-.86,9]},{blue:[1.06,.90,44],lilac:[-1.03,.74,26],pin:[.92,.30,10]}]};
function seat(i,c=camera(0)){const s=(L.tall?SEAT.small:SEAT.big)[i],o={};for(const k in s){const[x,y,r]=s[k],sx=x*W/2,sy=L.tall?L.stage.y+y*L.stage.h/2:y*H/2,p=c.un(sx,sy);o[k]=[p[0],p[1],L.tall?r*clamp(W/390,.9,1.5):r*Math.max(.7,Math.min(W/1440,H/900))]}return o}
function rollAll(i,c,T=1.35){const s=seat(i,c);for(const k in s){const[x,y,r]=s[k];calm||cur<0?ball[k].put(x,y,r):ball[k].roll(x,y,T+(k==='blue'?.15:0),r,k==='pin'?.12:0)}L.balls=Object.values(s);return s}
const gold=(x,y,r,...via)=>{const b=ball.gold;b.dip=0;if(calm){b.put(x,y,r);return}b.go(...via,{x,y,r,h:via.length?46*L.U:120*L.U,T:via.length?.34:.62,hit:()=>{P.wave(x,y,120,190*L.U,900);b.go({x,y,r,h:16*L.U,T:.20})}})};

// ---------- перелёты. Каждая сцена собирается по-своему
const R=Math.random,H0=()=>Math.max(L.U,.62);
const MOVE={
  hop:(o={})=>(i,f)=>({type:1,at:(o.at||0)+(o.by?o.by(f.x[i],f.y[i],i)*(o.span??.22):0)+R()*(o.rnd??.07),T:(o.T||.56)+R()*.14,H:((o.H||52)+R()*46)*H0()}),
  rain:()=>(i,f)=>({type:2,at:.05+R()*.75+.22*smooth(-H/2,H/2,f.y[i]),T:1.15+R()*.25,H:900+R()*500,a:(R()-.5)*150,b:(R()-.5)*130-40,from:[f.x[i],f.y[i]-20,5000]}),
  whirl:(cx,cy)=>(i,f)=>f.kind[i]===9?{type:1,at:R()*.25,T:.7,H:60*H0()}:{type:3,at:R()*.10,T:1.25+R()*.38,H:(14+R()*46)*H0(),a:cx,b:cy,c:TAU*.42+R()*1.1,d:(30+R()*90)*H0()},
  slide:()=>(i,f)=>{const z=f.zone[i];if(f.kind[i]>1)return{type:1,at:R()*.2,T:.7+R()*.2,H:60*H0()};return{type:4,at:.02+z*.085+R()*.015,T:1.18,H:(20+R()*50)*H0(),a:1.15,c:(z%2?1:-1)*W*(L.tall?1.05:.72),k0:.05,k1:.42}},
  clock:f0=>(i,f)=>{if(f.kind[i]>1)return{type:1,at:R()*.3,T:.6+R()*.2,H:50*H0()};const z=f.zone[i],d=f0.dir[z],u=((d[2]+Math.PI/2)/TAU+1)%1,g=z===f0.gold,e=8*L.U,ox=d[0]+Math.cos(d[2])*e,oy=d[1]+Math.sin(d[2])*e;return{type:1,at:.10+u*.72+R()*.06,T:.48+R()*.08,H:(70+R()*50)*H0(),ox,oy,lt:g?1.62:1.40,lT:g?.52:.34}},
  stream:(nx,ny,f0)=>(i,f)=>{if(f.kind[i]>1)return{type:1,at:.5+R()*.6,T:.6+R()*.2,H:50*H0()};const b=f0.box,u=clamp((b.y1-f.y[i])/(b.y1-b.y0),0,1),pass=.62+u*.86+R()*.07,near=.44+R()*.12,fall=.24+.24*(1-u),a=(R()-.5)*20*L.U;return{type:5,at:pass-near,T:near+fall,H:(8+R()*16)*L.U,a:nx+a,b:ny+(R()-.5)*8,d:near/(near+fall),k0:near/(near+fall)-.03,k1:near/(near+fall)+.05}},
  corn:(by)=>(i,f)=>f.kind[i]===0?{type:1,at:.34+by(f.x[i],f.y[i])*.72+R()*.10,T:.50+R()*.14,H:(110+R()*90)*H0()}:{type:1,at:R()*.35,T:.55+R()*.25,H:(40+R()*60)*H0()},
  burst:(cx,cy)=>(i,f)=>{const dx=P.x[i]-cx,dy=P.y[i]-cy,l=Math.hypot(dx,dy)||1,p=(90+R()*230)*H0();if(f.kind[i]===9&&P.kind[i]===9)return{type:1,at:0,T:.5,H:0};return{type:6,at:l/2600+R()*.05,T:1.10+R()*.42,H:(130+R()*330)*H0(),a:dx/l*p,b:dy/l*p,c:.55}}
};
const place=(f,how)=>P.to(P.match(f),calm?null:how);

// ---------- расписание внутри сцены
let line=[];const at=(t,fn)=>calm?fn():line.push({t:clock+t,fn}),runLine=()=>{for(const e of line.filter(e=>e.t<=clock))e.fn();line=line.filter(e=>e.t>clock&&!e.off)};
const sweep=(t=0)=>{if(!calm)at(t,()=>{shine=0})};let shine=9;

// ---------- слова
const secs=$$('.sc');
const glue=t=>t.replace(/(^|[ \u00a0])([а-яё]{1,2}) (?=\S)/gi,'$1$2\u00a0');
function words(el,text){el.innerHTML='';let n=0;for(const w of glue(text).split(' ')){const o=document.createElement('span'),i=document.createElement('i');o.className='w';o.style.setProperty('--i',n++);i.textContent=w;o.append(i);el.append(o,' ')}}
function retell(el,text){if(el.dataset.t===text)return;el.dataset.t=text;const s=el.closest('.sc');words(el,text);if(s.classList.contains('on')&&!calm){s.classList.remove('on');s.style.visibility='visible';void el.offsetWidth;for(const u of s.querySelectorAll('.up'))u.style.transition='none';s.classList.add('on');requestAnimationFrame(()=>{for(const u of s.querySelectorAll('.up'))u.style.transition='';s.style.visibility=''})}}
// ---------- примеры работ: фотографии лежат на том же велюре, жемчуг расступается к краям
let gal=false,home=0,choice=null,topAt=0;const box=$('#works');
function shelf(){const n=W<700?2:W<1080?3:4,g=$('#shelf');if(g.children.length===n)return;const h=Array(n).fill(0),cols=h.map(()=>document.createElement('div'));
  CFG.photos.forEach((p,i)=>{const k=CFG.works.findIndex(w=>w.id===(p.work||p.id)),c=h.indexOf(Math.min(...h)),b=document.createElement('button'),m=document.createElement('img');b.type='button';b.className='shot';b.style.setProperty('--i',i);b.style.setProperty('--r',((i*37)%7-3)*.28+'deg');m.width=p.size[0];m.height=p.size[1];m.loading=i<8?'eager':'lazy';m.decoding='async';m.alt=p.alt||CFG.works[k].order;m.src=`img/g/${p.id}.webp`;b.append(m);b.onclick=()=>leaveWorks(k);h[c]+=p.size[1]/p.size[0]+.04;cols[c].append(b)});g.replaceChildren(...cols)}
function openWorks(push=true){if(gal)return;gal=hold=true;home=Math.max(0,cur);auto=tour=false;choice=null;shelf();secs.forEach(s=>{s.classList.remove('on');s.inert=true});$('main').inert=$('#nav').inert=$('header').inert=true;body.classList.add('gallery');
  if(ready){line=[];labels(false);$('#cal').classList.remove('on');beat=0;held=null;dims=[];S.dimples.fill(0);S.grid[3]=0;lift();P.hand.on=false;L.balls=Object.values(seat(ORDER));rollAll(ORDER);const b=ball.gold,r=(L.tall?20:46)*(L.tall?1:Math.min(W/1440,H/900));look(0,1,1.1,.008);L.sy1=H/2+14;const f=memo('gal',()=>Shapes.aside(L,[[-W/2,-H/2,W/2,-H/2+(L.tall?128:190)]]));place(f,MOVE.burst(L.stage.x,L.stage.y));b.go({x:-W/2+r*.6,y:H/2-r*2.4,r,h:160*H0(),T:.7});spray(WINE,L.stage.x,L.stage.y,1.0,Math.hypot(W,CH)*1.1)}
  body.dataset.tone='light';edge(WINE);box.hidden=false;void box.offsetWidth;box.classList.add('on');box.scrollTop=topAt;box.focus({preventScroll:true});if(push)try{history.pushState({works:1},'')}catch(e){}}
// выход: крестик, Esc, кнопка «назад» на телефоне или выбранная работа
function leaveWorks(k=null){if(!gal)return;choice=k;let gone=false;if(history.state?.works){try{history.back();gone=true}catch(e){}}setTimeout(shutWorks,gone?160:0)}
function shutWorks(){if(!gal)return;gal=hold=false;topAt=box.scrollTop;body.classList.remove('gallery');box.classList.remove('on');setTimeout(()=>{if(!gal)box.hidden=true},320);$('main').inert=$('#nav').inert=$('header').inert=false;const k=choice;choice=null;if(k!==null){st.work=k;workText();got(CAKE)}
  const i=k===null?home:CAKE;if(!ready){flatShow?.(i);return}goal=i;cur=-2;pick(i);jump(i)}
let flatShow=null;addEventListener('popstate',()=>{if(gal)shutWorks()});
$('#shut').onclick=()=>leaveWorks();$('#shelfOwn').onclick=()=>leaveWorks(-1);
function hush(){secs.forEach((s,i)=>{s.classList.remove('on');s.inert=i!==cur})}
const speak=()=>secs[cur].classList.add('on');

// ---------- 0. Возраст
let ageForm=null,auto=true,autoAt=0;const SHOW=[7,18,30,5,50,3,25];
const ageBox=()=>({x:L.stage.x,y:L.stage.y+(L.tall?2:0),w:L.stage.w*(L.tall?.98:1),h:L.stage.h*(L.tall?.94:1)});
const ageShape=(n=st.age)=>memo('a'+n,()=>{const b=ageBox();return n?Shapes.digits(L,String(n),b.x,b.y,b.w,b.h,{seed:3}):Shapes.heartForm(L,b.x,b.y,Math.min(b.w*.84,b.h*.96))});
function ageGold(f){const r=(L.tall?25:62)*(L.tall?clamp(W/390,.9,1.4):Math.max(.7,Math.min(W/1440,H/900)));if(L.tall){const b=f.box,s=L.stage;return s.y+s.h/2-b.y1>r*2.6?[b.x1-r*1.3,b.y1+r*1.5,r]:[Math.max(-W/2+r*1.15,b.x0-r*1.15),b.y1-r*.95,r]}return[W/2*.70,H/2*.925,r]}
function setAge(n,user){if(!ready){st.age=clamp(n,0,99);got(AGE);ageText();return}
  n=clamp(n,0,99);const same=n===st.age;st.age=n;if(user){auto=false;got(AGE)}if(same&&cur===AGE&&ageForm)return;ageText();if(cur!==AGE)return;const f=ageForm=ageShape(),x0=f.box.x0,x1=f.box.x1,g=ageGold(f),b=ball.gold;
  place(f,MOVE.hop({by:x=>clamp((x-x0)/(x1-x0),0,1),span:.20,T:.50,H:46}));if(!calm)b.go({x:mix(b.x,g[0],.5),y:mix(b.y,g[1],.5),r:g[2],h:(L.tall?46:90)*H0(),T:.30},{x:g[0],y:g[1],r:g[2],h:14,T:.18});if(user||R()<.6)sweep(.62)}
function ageText(){const a=$('#age');if(document.activeElement!==a)a.value=st.age||'';a.hidden=!st.age&&document.activeElement!==a;$('#ageWord').textContent=st.age?plural(st.age,['год','года','лет']):'без цифры';$('#noAge').textContent=st.age?'Повод без цифры':'Вернуть цифру';retell($('h1'),st.age?'Торт начинается с цифры':'Торт начинается с повода');if(st.work===0)workText()}
// ---------- 1. Торт
let wk=null,tour=true,tourAt=0;const CUT=CFG.works.filter(w=>!w.card).length,PIN=Math.min(5,CUT);
const skin=i=>i===CAKE?{hex:now().velour||PINK,tone:now().light?'light':'dark'}:SC[i];
// цвет вокруг страницы: шапка браузера и то, что видно, если потянуть за край
const edge=hex=>{$('meta[name=theme-color]').content=root.style.background=hex};
// велюр, цвет слов и большие шары под сцену или торт
function dress(i,x,y,o={}){const s=skin(i),w=i===CAKE?now():{};spray(s.hex,x,y,o.T??1.12,o.reach||0);const tone=()=>{body.dataset.tone=s.tone;edge(s.hex)};calm||!o.wait?tone():at(o.wait,tone);const b=w.balls;ball.blue.tint(b?satin(b[0]):BLUE);ball.lilac.tint(b?satin(b[1]):LILAC)}
function workText(){const w=now(),own=!!w.own;retell($('#workTitle'),st.age||!w.plain?w.title.replace('{age}',years(st.age)):w.plain);$('#workText').textContent=own?'':st.age===w.same?.[0]?w.same[1]:w.text;$('#workText').hidden=own;$('#ownCake').hidden=!own;$('#ownWork').setAttribute('aria-pressed',own);$('#takeWork').textContent=own?'Дальше, к вкусу':'Хочу похожий';tiles()}
// пять работ на виду, шестая плитка открывает все. Если выбрана другая, она встаёт пятой
function tiles(){const box=$('#thumbs');if(!box.children.length){for(let i=0;i<PIN;i++){const b=document.createElement('button'),m=document.createElement('img');b.type='button';m.alt='';m.decoding='async';b.append(m);b.onclick=()=>setWork(b.k,true);box.append(b)}const more=document.createElement('button'),m=document.createElement('img'),t=document.createElement('span');more.type='button';more.className='more';m.alt='';m.src='img/t/more.webp';t.textContent='+'+(CFG.photos.length-PIN);more.setAttribute('aria-label',`Все примеры работ, ещё ${CFG.photos.length-PIN}`);more.append(m,t);more.onclick=()=>openWorks();box.append(more)}
  for(let i=0;i<PIN;i++){const b=box.children[i],k=i===PIN-1&&st.work>=PIN?st.work:i;if(b.k!==k){b.k=k;const w=CFG.works[k];b.firstChild.src=`img/t/${w.id}.webp`;b.setAttribute('aria-label',w.order)}b.setAttribute('aria-pressed',k===st.work)}}
function goldByCake(q){const r=(L.tall?19:46)*(L.tall?1:Math.min(W/1440,H/900)),p=q.c.un(L.stage.x-(L.tall?L.stage.w*.40:Math.min(W*.20,H*.36)),L.stage.y+L.stage.h*(L.tall?.36:.42));return[p[0],p[1],r]}
const turn=d=>st.work<0?(d>0?0:CFG.works.length-1):(st.work+d+CFG.works.length)%CFG.works.length;
function setWork(k,user){if(user)tour=false;if(k===st.work)return;st.work=k;workText();keep();if(st.got.includes(CAKE))nav();if(!ready||cur!==CAKE)return;fit(CAKE);bring(k);const s=seat(CAKE,camera(tiltOf(k)));L.balls=Object.values(s);const q=wk=work(k);
  look(q.a,1,1.0,.006);line=line.filter(e=>!e.tone);dress(CAKE,q.x,q.y,{T:1.0,wait:.30,reach:Math.hypot(W,CH)*1.15});drops(q.list,{delay:.34});place(q.f,MOVE.hop({by:(x,y)=>clamp(Math.hypot(x-q.x,y-q.y)/(q.r*3),0,1),span:.30,at:.10,T:.62,H:70}));for(const n in s)ball[n].roll(...s[n].slice(0,2),.9,s[n][2]);const g=goldByCake(q);gold(...g);sweep(1.05);if(!STEP)setTimeout(()=>{if(st.work===k){bring(turn(1));jobs.push([CAKE,()=>work(turn(1))]);workJobs()}},1500)}
// ---------- 2. Вкус
let cut=null,real=false,kut=null,demo=true,realAt=0;const tasteCol=[];
function layersOf(k){if(!tasteCol[k])tasteCol[k]=flavour(k).layers.map(([name,hex,h])=>{const light=hex=>{const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return'#'+c.map(v=>Math.round(v+(255-v)*.26).toString(16).padStart(2,'0')).join('')},dark=hex=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*.80).toString(16).padStart(2,'0')).join('');return{name,h,c:paint(hex),c2:paint(light(hex)),c3:paint(dark(hex))}}),tasteCol[k].cream=paint(flavour(k).cream||'#fff6ec');return tasteCol[k]}
const slice=(k=st.taste)=>memo('t'+k,()=>sliceOf(k));
function sliceOf(k){L.heap=L.corner&&[L.corner[0],L.corner[1],Math.round(L.corner[2]*.68),-1];const s=L.stage,w=L.tall?Math.min(s.w*.88,s.h*1.30):Math.min(W*.355,H*.62),h=L.tall?s.h*.60:H*.395;const f=Shapes.slice(L,s.x-(L.tall?0:W*.036),s.y+(L.tall?s.h*.17:H*.070),w,h,layersOf(k));L.heap=L.corner;return f}
// настоящий разрез встаёт на место жемчужного, жемчуг собирается вокруг него
function peek(on,user){if(user)demo=false;realAt=0;const t=taste();on=on&&!!t.cut;const was=real;real=on;peekText();if(cur!==TASTE||!ready)return;fit(TASTE);labels(false);
  if(on){fetchPics(t.cut);const q=kut=cutOf(st.taste);rollAll(ASIDE,q.c,1.0);look(q.a,1,1.1,.008);drops(q.list,{delay:.30});place(q.f,MOVE.hop({by:(x,y)=>clamp(Math.hypot(x-q.x,y-q.y)/(q.r*3),0,1),span:.26,at:.04,T:.66,H:90}));gold(...goldByCake(q));sweep(1.1);at(1.15,()=>labels(true))}
  else{lift();rollAll(TASTE,undefined,1.0);look(0,1,1.0,-.008);cut=slice();const b=cut.box;place(cut,MOVE.hop({by:(x,y)=>clamp((b.y1-y)/(b.y1-b.y0),0,1.2),span:.36,at:was?.12:0,T:.60,H:80,rnd:.09}));gold(...goldOnTop());sweep(1.05);at(.85,()=>labels(true))}}
const peekText=()=>{const e=$('#peek');e.hidden=!taste().cut;e.textContent=real?'Показать слои':'Показать настоящий разрез'};
function goldOnTop(){const r=(L.tall?21:42)*(L.tall?1:Math.max(.7,Math.min(W/1440,H/900)));const t=cut.tops[2];return[t[0],t[1]-t[2]*.55-r*.45,r]}
function tasteText(){const t=taste(),own=!!t.own;retell($('#tasteTitle'),t.name);$('#tasteText').textContent=own?'':t.text;$('#tasteLine').hidden=own;peekText();$('#ownTaste').hidden=!own;$('#ownFlavour').setAttribute('aria-pressed',own);$('#takeTaste').textContent=own?'Дальше, к гостям':'Беру этот вкус';$$('#tastes button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===st.taste)})}
function labels(on){const el=$('#layers');el.classList.toggle('on',on&&!L.tall&&H>=520);if(!on)return;el.innerHTML='';if(real&&kut){const m=kut.list[0],x0=m.sx-m.ax*m.wd,y0=m.sy-m.ay*m.h0,x1=x0+m.wd+20;for(const[i,[v,u,t]]of(taste().cut.marks||[]).entries()){const s=document.createElement('span'),a=x0+u*m.wd;s.textContent=t;s.className='far';s.style.cssText=`left:${a}px;top:${y0+v*m.h0}px;width:${Math.min(W/2-a-10,x1-a+225)}px;--w:${x1-a}px;transition-delay:${i*.09}s`;el.append(s)}void el.offsetWidth;for(const s of el.children)s.classList.add('in');return}const l=layersOf(st.taste);l.forEach((q,i)=>{const s=document.createElement('span');s.textContent=q.name;const e=cut.edge,n=l.length,top=(e[i]+e[i+1])/2+(i===n-2?(e[n-2]-e[n-1])*.20:0);s.style.left=cut.box.x1+16+'px';s.style.width=Math.min(210,W/2-cut.box.x1-26)+'px';s.style.top=top+'px';s.style.transitionDelay=i*.09+'s';el.append(s)});void el.offsetWidth;for(const s of el.children)s.classList.add('in')}
function setTaste(k,user){if(!ready){st.taste=k;tasteText();got(TASTE);return}
  if(user)demo=false;if(k===st.taste&&cut){if(user)got(TASTE);return}st.taste=k;if(real&&!flavour(k).cut){real=false;lift();rollAll(TASTE,undefined,.9);look(0,1,.9)}tasteText();if(user)got(TASTE);if(cur!==TASTE)return;if(real)return peek(true);realAt=0;fit(TASTE);cut=slice();const b=cut.box;place(cut,MOVE.hop({by:(x,y)=>clamp((b.y1-y)/(b.y1-b.y0),0,1.2),span:.40,T:.46,H:44,rnd:.09}));$('#layers').classList.remove('on');at(.5,()=>labels(true));const g=goldOnTop();ball.gold.go({x:g[0],y:g[1],r:g[2],h:150*H0(),T:.86,hit:q=>{P.wave(g[0],g[1],110,170*L.U,900);q.go({x:g[0],y:g[1],r:g[2],h:18,T:.2})}});sweep(.95)}
// ---------- 3. Гости
let cake3=null,pieT=0;
const pie=(n=st.guests)=>memo('g'+n,()=>pieOf(n));
function pieOf(g){const s=L.stage,R0=L.tall?Math.min(s.h*.47,s.w*.43):Math.min(H*.35,W*.235);return Shapes.pie(L,s.x+(L.tall?0:W*.004),s.y+(L.tall?6:H*.018),R0*(L.tall?.88+.12*smooth(4,34,g):.76+.24*smooth(4,34,g)),g)}
let shown=0;function guestText(){const g=st.guests,t=`${guestsOf(g)}, значит ${kilos(g)}`,el=$('#guestTitle'),k=t.split(' ');if(el.children.length===k.length)[...el.children].forEach((s,i)=>{const q=s.firstChild;if(q.textContent!==k[i])q.textContent=k[i]});else words(el,t);const r=$('#guests');r.value=g;r.style.setProperty('--v',(g-4)/56*100+'%');r.setAttribute('aria-valuetext',`${guestsOf(g)}, ${kilos(g)}`)}
function money(dt){const v=cost(st.guests);if(shown===v)return false;shown=Math.abs(v-shown)<12||!dt?v:shown+(v-shown)*(1-Math.exp(-dt*11));$('#price').textContent=rub(Math.round(shown/10)*10);return true}
function setGuests(n){n=clamp(n|0,4,60);if(n===st.guests)return;st.guests=n;guestText();got(GUESTS);pieT=clock;if(!ready)money(0)}
function repie(){pieT=0;if(cur!==GUESTS)return;place(cake3=pie(),MOVE.hop({T:.34,H:18,rnd:.05}));const g=goldMid();ball.gold.go({x:g[0],y:g[1],r:g[2],h:26*H0(),T:.26})}
const goldMid=()=>{const s=L.stage;return[s.x+(L.tall?0:W*.004),s.y+(L.tall?6:H*.018),Math.max(6,cake3.rr[0]*.80)]};
// ---------- 4. Кондитер: единица целиком из золота
const oneForm=()=>memo('1',()=>{const s=L.stage,f=Shapes.digits(L,'1',s.x-(L.tall?0:W*.01),s.y+(L.tall?12:H*.045),s.w*.62,s.h*(L.tall?.82:.86),{seed:9,strays:70,upper:.42});for(let i=0;i<P.n;i++)if(f.kind[i]<2||f.kind[i]===3)f.c[i]=P.sd[i]<.965?GOLD:WHITE;return f});
// Рука кондитера с розой: снимок настоящий, рука входит справа и держит цветок у верха единицы. rose: где на снимке центр розы
const ROSE=[.205,.30],HAND=[1000,982];
function hand(b){fetchPics({parts:[{img:'hand'}]});const w=L.tall?clamp(L.stage.h*.62,104,190):Math.min(H*.44,W*.28),h=w*HAND[1]/HAND[0],rx=Math.max(b.x1-(L.tall?.04:.02)*w,W/2-w*(1-ROSE[0])),x=W/2+6,k=(W/2+6-rx)/(1-ROSE[0]),ww=Math.max(w,k),hh=h*ww/w,y=b.y0+(L.tall?.10:.06)*(b.y1-b.y0)+hh*(.5-ROSE[1]),sh=(u,v,r)=>({x:x-ww*(1-u),y:y+hh*(v-.5),z:0,rx:r*ww,tall:26,sh:1});
  const o={far:ww*1.15,wait:calm?-9:1.75,t:calm?9:0,al:0,sq:1,z:0,out:0,hit:1},put=c=>cakes.push({...o,...c,x1:c.x,y1:c.y});for(const q of[sh(ROSE[0],ROSE[1],.155),sh(.52,.37,.09),sh(.72,.52,.13),sh(.93,.70,.15)])put(q);put({img:'hand',x,y,w:ww,h:hh,ax:1,ay:.5,rx:0,tall:0})}
// ---------- 5. Календарь
const now0=()=>{const d=new Date;d.setHours(0,0,0,0);return d},today=now0(),firstDay=new Date(today.getFullYear(),today.getMonth(),today.getDate()+CFG.lead);
const key=(y,m)=>`${y}-${String(m+1).padStart(2,'0')}`,months=[];
function monthOf(y,m){const n=new Date(y,m+1,0).getDate(),off=(new Date(y,m,1).getDay()+6)%7,busy=new Set(CFG.busy[key(y,m)]||[]),far=(y-today.getFullYear())*12+m-today.getMonth();
  if(CFG.sample&&!CFG.busy[key(y,m)]){const q=rng(y*100+m*7+5);for(let d=1;d<=n;d++){const w=(off+d-1)%7;if(q()<[.30,.42,.52,.30,.66,.74,.50][w]*Math.pow(.80,Math.max(0,far-1)))busy.add(d)}}
  const days=[];for(let d=1;d<=n;d++){const t=new Date(y,m,d);days.push({d,k:off+d-1,t,s:t<firstDay?'past':busy.has(d)?'busy':'free'})}return{y,m,off,days,rows:Math.ceil((off+n)/7),free:days.filter(d=>d.s==='free')}}
for(let i=0;i<=CFG.months;i++){const d=new Date(firstDay.getFullYear(),firstDay.getMonth()+i,1);months.push(monthOf(d.getFullYear(),d.getMonth()))}
while(months.length>1&&months[0].free.length<4)months.shift();
let mi=0,cal=null,held=null;const same=(a,b)=>a&&b&&a.getTime()===b.getTime();
const later=d=>d.t-firstDay>6*864e5,suggest=M=>M.free.find(d=>d.t.getDay()===6&&later(d))||M.free.find(d=>d.t.getDay()===6)||M.free.find(d=>d.t.getDay()%6===0)||M.free[0];
function calGeo(){const M=months[mi],s=L.stage,p=L.tall?Math.min((W-26)/7,(s.h-40)/(M.rows+.62),92):H<520?Math.min(W*.07,(H-92)/(M.rows+.35)):Math.min(118*Math.max(W/1440,.8),W*.082,(H-250)/M.rows,150),x0=(L.tall?0:W*.178)-p*3,top=L.tall?s.y-s.h/2+p*.98+Math.max(0,(s.h-40-p*(M.rows+.62))*.4):H<520?-H/2+34+p*.72:Math.max(-H/2+112+p*.60,-(M.rows-1)*p/2-H*.045);return{p,x0,y0:top,Rc:p*(L.tall?.40:.385)}}
const cell=(k,g=cal)=>({x:g.x0+k%7*g.p,y:g.y0+Math.floor(k/7)*g.p});
function calUI(anim=true){const M=months[mi],g=cal,el=$('#days'),wk7=$('#week');wk7.innerHTML='';['пн','вт','ср','чт','пт','сб','вс'].forEach((t,i)=>{const b=document.createElement('b');b.textContent=t;b.style.left=g.x0+i*g.p+'px';b.style.top=g.y0-g.p*(L.tall?.90:.80)+'px';wk7.append(b)});
  el.innerHTML='';for(const d of M.days){const b=document.createElement('button'),c=cell(d.k),r=Math.max(22,g.Rc*1.02);b.type='button';b.textContent=d.d;b.className=d.s;Object.assign(b.style,{left:c.x-r+'px',top:c.y-r+'px',width:2*r+'px',height:2*r+'px',transitionDelay:anim?.25+(d.k%7+Math.floor(d.k/7))*.05+'s':'0s'});b.dataset.d=d.d;b.at=c;b.setAttribute('aria-label',`${dateOf(d.t)}, ${DAY[d.t.getDay()]}, ${d.s==='free'?'свободно':d.s==='busy'?'занято':'уже не успеть'}`);if(d.s!=='free')b.setAttribute('aria-disabled','true');el.append(b)}
  void el.offsetWidth;for(const b of el.children)b.classList.add('in');
  const m=$('#month');m.style.left=g.x0-g.Rc+'px';m.style.width=g.p*6+g.Rc*2+'px';m.style.top=g.y0+(M.rows-1)*g.p+g.Rc+(L.tall?2:H<520?-4:18)+'px';$('#monthName').textContent=`${MON[M.m]} ${M.y}`;const a=$('#prev'),z=$('#nextM');a.hidden=mi===0;z.hidden=mi===months.length-1;if(mi)a.textContent=MON[months[mi-1].m];if(mi<months.length-1)z.textContent=MON[months[mi+1].m];mark()}
function mark(){const M=months[mi];for(const b of $('#days').children){const d=M.days[b.dataset.d-1],on=same(d.t,st.date)&&!held;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',on)}dateText()}
function dateText(){const d=st.date;$('#take').textContent=d?`Занять ${dateOf(d)}`:'Выберите день';if(cur===ORDER&&!st.sent)retell($('#orderTitle'),d?`Занимаем ${dateOf(d)}`:'Почти готово')}
// Цифру дня прячет сам шар: пока он над лункой, её не видно, ушёл, и она проявляется
function cover(){const o=ball.gold,s=Math.sin(S.cam.a),c=Math.cos(S.cam.a),k=D/Math.max(200,D-o.y*s-o.z*c)*S.cam.k,x=(o.x+S.par[0]*o.z)*k,y=(o.y*c-o.z*s+S.par[1]*o.z)*k,r=o.r*k,t=L.tall||H<520?9:14;
  for(const b of $('#days').children){const d=Math.hypot(b.at.x-x,b.at.y-y),h=d<r+(b.under?t*1.3:t*.85);if(h!==!!b.under){b.under=h;b.classList.toggle('under',h)}}}
let dims=[];function press(anim=true){const M=months[mi];S.grid.set([cal.x0,cal.y0,cal.p,cal.Rc]);dims=[];for(const d of M.days)if(d.s!=='past')dims.push({k:d.k,t:anim&&!calm?-(.20+(d.k%7+Math.floor(d.k/7))*.062):9});S.dimples.fill(0);if(calm||!anim)for(const q of dims)S.dimples[q.k]=1}
let leaving=0;function dimples(dt){if(leaving>0){leaving-=dt/.35;for(let k=0;k<42;k++)S.dimples[k]*=Math.max(0,1-dt*9);if(leaving<=0){S.dimples.fill(0);S.grid[3]=0}return true}let on=false;for(const q of dims)if(q.t<1){q.t+=dt/.34;const u=clamp(q.t,0,1);S.dimples[q.k]=u<=0?0:outBack(u,1.9);on=true}return on}
const busyForm=()=>memo('d'+mi,busyOf);
function busyOf(){L.heap=L.tall?null:[-W/2-10*L.U,H/2+20*L.U,Math.round(L.corner[2]*1.05),1];const M=months[mi],b=M.days.filter(d=>d.s==='busy').map(d=>({...cell(d.k),k:d.d+M.m,max:L.tall?10:15}));const f=Shapes.cells(L,b,cal.Rc,cal.Rc*.50);L.heap=L.corner;return f}
const goldR=()=>cal.Rc*.80;
function goldTo(k,...via){const c=cell(k),b=ball.gold,r=goldR(),z=-cal.Rc*.30,U=H0();if(calm){b.put(c.x,c.y,r);b.z=r+z;return}b.go(...via,{x:c.x,y:c.y,r,z,h:(via.length?50:90)*U,T:via.length?.32:.42,hit:()=>{P.wave(c.x,c.y,190,190*L.U,1000);cam.hit=.5;b.go({x:c.x,y:c.y,r,z,h:15*U,T:.19})}})}
function chooseDay(d,user){st.date=d.t;if(user)got(DATE);mark();nav();keep();if(ready)goldTo(d.k)}
function flipMonth(s){mi=clamp(mi+s,0,months.length-1);if(!ready){st.date=suggest(months[mi]).t;return}
  cal=calGeo();calUI();press();place(busyForm(),MOVE.corn((x,y)=>clamp(((x-cal.x0)/cal.p*s+(s<0?6:0)+(y-cal.y0)/cal.p)/11,0,1)));const M=months[mi],d=M.free.find(q=>same(q.t,st.date))||suggest(M);if(d){st.date=d.t;at(.75,()=>{mark();goldTo(d.k)})}mark()}
// ---------- 6. Заявка
const orderBox=()=>{const s=L.stage;return L.tall?{x:0,y:s.y-s.h*.14,w:Math.min(W-52,560),h:s.h*.56}:{x:s.x,y:-H*.10,w:W*.46,h:H*.40}};
const orderForm=()=>memo('o'+(st.date||suggest(months[mi]).t).toDateString(),orderOf);
function orderOf(){const b=orderBox(),d=st.date||suggest(months[mi]).t,t=`${d.getDate()}.${String(d.getMonth()+1).padStart(2,'0')}`,u=Shapes.line(t,b.w,b.h,1e9).h;
  return Shapes.date(L,t,b.x,b.y,b.w,b.h,{x0:b.x-b.w/2,x1:b.x+b.w/2,y:b.y+u/2+(L.tall?16:46*L.U),sag:L.tall?clamp(L.stage.y+L.stage.h/2-b.y-u/2-28,16,46):H*.12,n:3,rows:3})}
function summary(){const w=now(),t=taste(),el=$('#sum'),d=st.date,it=[[AGE,years(st.age)],[CAKE,w.own?(st.idea?`свой торт: ${short(st.idea)}`:'свой вариант торта'):w.order],[TASTE,t.own?(st.wish?`свой вкус: ${short(st.wish)}`:'свой вкус'):t.name.toLowerCase()],[GUESTS,`${guestsOf(st.guests)}, ${kilos(st.guests)}, ${rub(cost(st.guests))}`],[DATE,d?dateOf(d):'день не выбран']];el.innerHTML='';for(const[i,s]of it){const b=document.createElement('button');b.type='button';b.textContent=s;b.onclick=()=>go(i);b.setAttribute('aria-label',`Изменить: ${s}`);el.append(b)}}
function letter(){const w=now(),t=taste(),d=st.date;return`Здравствуйте! Хочу сделать заказ${d?` на ${dateOf(d)} ${d.getFullYear()}, ${DAY[d.getDay()]}`:''}.\nПовод: ${years(st.age)}\n${w.own?`Торт: свой вариант. ${st.idea||'Опишу в чате'}`:`Понравилось: ${w.order}`}\nВкус: ${t.own?`свой. ${st.wish||'Обсудим в чате'}`:t.name.toLowerCase()}\nГостей: ${st.guests}, это ${kilos(st.guests)}, по расчёту ${rub(cost(st.guests))}\nМеня зовут ${st.who}, связь: ${st.contact}`}
let beat=0;function heartForm(){const s=L.stage;return memo('h',()=>Shapes.heartForm(L,s.x+(L.tall?0:W*.018),s.y+(L.tall?0:-H*.01),L.tall?Math.min(s.w*.86,s.h*1.0):Math.min(H*.66,W*.40)))}
function thank(){if(!ready)return;fit(ORDER);const b=ball.gold,f=heartForm();place(f,MOVE.burst(b.x,b.y));const s=L.stage;const hx=s.x+(L.tall?0:W*.018);gold(hx,s.y-(L.tall?6:14*L.U),(L.tall?20:44)*(L.tall?1:Math.min(W/1440,H/900)),{x:hx,y:s.y,h:210*H0(),T:.75});sweep(1.5);beat=clock+1.9}
async function send(e){e.preventDefault();const a=$('#who'),b=$('#contact'),er=$('#err');st.who=a.value.trim();st.contact=b.value.trim();a.classList.toggle('bad',!st.who);b.classList.toggle('bad',st.contact.length<3);
  if(!st.who){er.textContent='Напишите имя, чтобы было к кому обратиться.';a.focus();return}if(st.contact.length<3){er.textContent='Оставьте телефон или ник, иначе ответить будет некуда.';b.focus();return}er.textContent='';document.activeElement?.blur();
  st.sent=true;got(ORDER);const copied=await copy();$('#form').hidden=$('#sum').hidden=true;$('#done').hidden=false;const tg=$('#tg');tg.hidden=!CFG.telegram;if(CFG.telegram)tg.href=`https://t.me/${CFG.telegram}?text=${encodeURIComponent(letter())}`;
  retell($('#orderTitle'),'Заявка собрана');$('#doneText').textContent=(CFG.telegram?'Откройте чат, текст уже внутри. ':copied?'Текст скопирован, осталось вставить его в чат с кондитером. ':'Скопируйте текст и отправьте его кондитеру. ')+'День закрепится, когда вы получите ответ.';thank()}
const copy=async()=>{try{await navigator.clipboard.writeText(letter());return true}catch(e){try{const t=document.createElement('textarea');t.value=letter();t.style.cssText='position:fixed;opacity:0';body.append(t);t.select();const ok=document.execCommand('copy');t.remove();return ok}catch(e){return false}}};
function reopen(){st.sent=false;$('#form').hidden=$('#sum').hidden=false;$('#done').hidden=true;$('#copy').textContent='Скопировать текст';beat=0}

// ---------- сцены: velour, tone, наклон камеры и как собирается
const SC=[
 {hex:RED,tone:'light',enter(from){const c=rollAll(AGE),f=ageForm=ageShape(),g=ageGold(f);look(0,1,1.3,from===-1?0:-.012);
    if(from===-1&&!calm){P.to(f,MOVE.rain());const s=c;for(const[k,d]of[['blue',.42],['lilac',.66],['pin',.95]]){const[x,y,r]=s[k];ball[k].put(x,y,r);ball[k].z=6000;ball[k].go({x,y,r,h:0,T:.01,wait:d,z:1500},{x,y,r,h:0,T:.36,hit:b=>{cam.hit=k==='blue'?1:.4;P.wave(x,y,r*2+60,r*2.4,1300);b.go({x,y,r,h:r*.22,T:.24})}})}
      const b=ball.gold;b.put(g[0],g[1],g[2]);b.z=6000;b.go({x:g[0],y:g[1],r:g[2],h:0,T:.01,wait:1.0,z:1500},{x:g[0],y:g[1],r:g[2],T:.34,hit:()=>{cam.hit=.6;P.wave(...g.slice(0,2),190,240,1300);b.go({x:g[0],y:g[1],r:g[2],h:24,T:.26})}});sweep(1.75);at(.55,speak)}
    else{place(f,MOVE.hop({by:(x,y)=>smooth(-H/2,H/2,y),span:.42,T:.80,H:150}));gold(...g);sweep(1.35);at(.62,speak)}autoAt=clock+5.4}},
 {hex:PINK,tone:'dark',enter(from){bring(st.work);rollAll(CAKE,camera(tiltOf(st.work)));const q=wk=work(st.work);look(q.a,1,1.45,.016);place(q.f,MOVE.whirl(q.x,q.y));drops(q.list,{delay:.82});gold(...goldByCake(q));at(.80,speak);sweep(1.75);tourAt=clock+7.5}},
 {hex:SKY,tone:'dark',enter(){real=false;peekText();rollAll(TASTE);cut=slice();if(taste().cut){fetchPics(taste().cut);if(demo&&!calm)realAt=clock+5.6}look(0,1,1.3,-.012);place(cut,MOVE.slide());const g=goldOnTop();ball.gold.go({x:g[0],y:g[1]-H*.30,r:g[2],h:80*H0(),T:.80},{x:g[0],y:g[1]-H*.34,r:g[2],h:0,T:.42},{x:g[0],y:g[1],r:g[2],h:120*H0(),T:.36,hit:b=>{P.wave(g[0],g[1],170,230*L.U,1100);cam.hit=.5;b.go({x:g[0],y:g[1],r:g[2],h:20,T:.22})}});if(calm)ball.gold.put(...g);at(.98,speak);at(1.45,()=>labels(true));sweep(1.85)}},
 {hex:RED,tone:'light',enter(){rollAll(GUESTS);const f=cake3=pie(),g=goldMid();look(0,1,1.3,.012);place(f,MOVE.clock(f));ball.gold.go({x:g[0],y:g[1],r:g[2],h:150*H0(),T:.42,hit:()=>{P.wave(g[0],g[1],130,300*L.U,1200);ball.gold.go({x:g[0],y:g[1],r:g[2],h:16,T:.2})}});if(calm)ball.gold.put(...g);at(.66,speak);sweep(2.0);at(2.2,()=>{if(P.busy<40)P.wave(g[0],g[1],60,200*L.U,700)})}},
 {hex:WINE,tone:'light',enter(){rollAll(MAKER);const s=L.stage,f=oneForm(),b=f.box,nx=b.x0+(b.x1-b.x0)*.60,ny=b.y0-(L.tall?17:40*L.U),r=(L.tall?19:48)*(L.tall?1:Math.min(W/1440,H/900));look(0,1,1.3,-.014);place(f,MOVE.stream(nx,ny,f));
    const G=[b.x1+r*(L.tall?1.7:1.6),b.y1-r*1.0,r];ball.gold.go({x:nx,y:ny,r,h:90*H0(),T:.46},{x:nx,y:ny,r,h:0,T:1.30},{x:mix(nx,G[0],.7),y:mix(ny,G[1],.42),r,h:60*H0(),T:.34},{x:G[0],y:G[1],r,h:70*H0(),T:.36,hit:q=>{P.wave(G[0],G[1],200,240*L.U,1100);cam.hit=.7;q.go({x:G[0],y:G[1],r,h:22,T:.24})}});if(calm)ball.gold.put(...G);hand(b);at(.80,speak);sweep(2.25)}},
 {hex:PINK,tone:'dark',enter(){rollAll(DATE);const M=months[mi];cal=calGeo();if(!st.date||!M.free.some(d=>same(d.t,st.date))){const j=months.findIndex(m=>m.free.some(d=>same(d.t,st.date)));if(j>=0){mi=j;cal=calGeo()}else st.date=suggest(months[mi]).t}const d=months[mi].free.find(q=>same(q.t,st.date)),k=d.k;look(0,1,1.2,.012);leaving=0;press();held=null;calUI();place(busyForm(),MOVE.corn((x,y)=>clamp(((x-cal.x0)+(y-cal.y0))/cal.p/11,0,1)));
    const r=goldR(),hop=(q,h,T)=>{const c=cell(q);return{x:c.x,y:c.y,r,h:h*H0(),T,hit:()=>P.wave(c.x,c.y,70,120*L.U,900)}},row=Math.floor(k/7)*7,a=clamp(k-3,row,k),b=clamp(k-1,row,k);const c0=cell(a);if(calm)goldTo(k);else goldTo(k,{x:c0.x,y:c0.y,r,h:150*H0(),T:.95},...(b>a?[hop(b,60,.30)]:[]));at(.72,()=>{speak();$('#cal').classList.add('on')});sweep(1.7)}},
 {hex:RED,tone:'light',enter(){rollAll(ORDER);const f=orderForm(),g=ball.gold;look(0,1,1.3,-.012);const q=f.dot;place(f,MOVE.burst(g.x,g.y));const r=Math.max(L.tall?9:22*L.U,q.r);gold(q.x,q.y-r*.05,r,{x:mix(g.x,q.x,.5),y:q.y-H*.12,h:300*H0(),T:.95});at(.78,speak);sweep(1.75)}}
];
// Смена сцены. Из любой в любую: новый перелёт начинается с того места, где жемчуг застали
const SPOT=[[.24,.34],[.17,.10],[-.2,-.5],[.17,0],[.2,-.42],[.45,.5],[0,0]];
function pick(i){if(i===cur||!ready)return;const from=cur;cur=i;body.dataset.scene=i;line=[];labels(false);$('#cal').classList.remove('on');if(from===DATE&&S.grid[3]){dims=[];if(calm){S.grid[3]=0;S.dimples.fill(0)}else leaving=1}lift();if(st.sent&&i!==ORDER)reopen();beat=0;held=null;hush();
  if(i===ORDER){if(!st.date)st.date=suggest(months[mi]).t;summary();dateText()}fit(i);const s=SC[i],[x,y]=SPOT[i],g=ball.gold,first=from===-1;dress(i,...(i===ORDER||i===MAKER?[g.x,g.y]:[x*W,L.tall?L.stage.y:y*H]),{T:first?0:1.12,wait:first?0:.42,reach:i===CAKE||from===CAKE?Math.hypot(W,CH)*1.25:0});s.enter(from);if(calm){secs[i].classList.add('on');if(i===DATE)$('#cal').classList.add('on')}
  $('#book').classList.toggle('off',i>=DATE);nav();seen(i);keep()}
// что сложить заранее, пока гость читает эту сцену
function seen(i){const go=k=>{if(k===AGE)jobs.push([AGE,()=>ageShape()]);if(k===CAKE)jobs.push([CAKE,()=>{bring(st.work);work(st.work)}]);if(k===TASTE)jobs.push([TASTE,()=>slice()]);if(k===GUESTS)jobs.push([GUESTS,()=>pie()]);if(k===MAKER)jobs.push([MAKER,()=>oneForm()]);if(k===DATE)jobs.push([DATE,()=>{const c=cal;cal=calGeo();busyForm();cal=c||cal}]);if(k===ORDER)jobs.push([ORDER,()=>orderForm()])};
  jobs=[];if(i<LAST)go(i+1);if(i===AGE&&auto)jobs.push([AGE,()=>ageShape(SHOW[(SHOW.indexOf(st.age)+1)%SHOW.length])]);if(i===CAKE)for(const d of[1,-1])jobs.push([CAKE,()=>{const k=turn(d);bring(k);work(k)}]);if(i>0)go(i-1);if(i===TASTE){if(taste().cut)jobs.push([TASTE,()=>cutOf(st.taste)]);CFG.tastes.forEach((t,k)=>jobs.push([TASTE,()=>slice(k)]))}if(i===ORDER)jobs.push([ORDER,()=>heartForm()]);if(!STEP)setTimeout(workJobs,calm?100:2300)}

// ---------- бусы внизу
const NAMES=['Возраст','Торт','Вкус','Гости','Кондитер','Дата','Заявка'],VAL=[()=>years(st.age),()=>now().nav,()=>taste().nav.split(',')[0],()=>guestsOf(st.guests),null,()=>st.date?dateOf(st.date):'Дата',null];
function buildNav(){const n=$('#nav');n.innerHTML='<svg aria-hidden="true"><path/></svg>';NAMES.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.style.setProperty('--y',sag(i)+'px');b.onclick=()=>go(i);n.append(b)});thread()}
const sag=i=>{const u=i/LAST*2-1;return(L.tall?7:9)*(1-u*u)};
function thread(){const n=$('#nav'),w=n.clientWidth,s=w/7,y0=(L.tall?20:19);let d='';for(let i=0;i<=48;i++){const u=i/48*2-1,x=s*.5+(w-s)*i/48;d+=(i?'L':'M')+x.toFixed(1)+' '+(y0+(L.tall?7:9)*(1-u*u)).toFixed(1)}n.querySelector('path').setAttribute('d',d);[...n.querySelectorAll('button')].forEach((b,i)=>b.style.setProperty('--y',sag(i)+'px'))}
function nav(){$$('#nav button').forEach((b,i)=>{const g=st.got.includes(i)&&VAL[i],t=g&&!L.tall&&H>=520?VAL[i]():NAMES[i];if(b.textContent!==t)b.textContent=t;b.classList.toggle('got',!!st.got.includes(i));b.setAttribute('aria-label',g?`${NAMES[i]}: ${VAL[i]()}`:NAMES[i]);i===cur?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')})}

let grab=null; // бусина в руке, см. календарь ниже
// ---------- прокрутка только выбирает сцену
// Колесо: двух щелчков хватает, чтобы уйти; движение назад считается после десятой доли сцены, чтобы дрожь не дёргала.
// Палец сцену не меняет: на телефоне для этого бусы внизу и кнопка в каждой сцене
const range=()=>Math.max(1,root.scrollHeight-innerHeight),unit=()=>range()/LAST,prog=()=>scrollY/unit();
let hold=false,last=0,far=0,way=1,still=0,wheel=-9,centre=false,tnow=0,goal=0,byTouch=false,finger=null;
const jump=i=>{scrollTo(0,unit()*i);last=far=prog();centre=false},take=i=>{i=clamp(i,0,LAST);if(i!==goal){goal=i;pick(i)}};
function go(i){i=clamp(i,0,LAST);goal=i;pick(i);jump(i)}
function choose(p){const near=Math.min(.45,180/unit());if(way*(p-far)>0)far=p;else if(way*(far-p)>.1){way=-way;far=p}const i=clamp(way>0?Math.max(goal,Math.floor(p+1-near)):Math.min(goal,Math.ceil(p-1+near)),0,LAST);if(i!==goal){take(i);centre=true}}
function scroll(dt){tnow+=dt;if(hold)return;const p=prog(),moved=Math.abs(p-last)>1e-4;last=p;still=moved?0:still+dt;
  if(byTouch){if(!finger&&still>.16&&Math.abs(p-goal)>.003)jump(goal);far=p;return}
  if(moved)choose(p);if(centre&&still>.3){if(tnow-still-wheel<.6)jump(goal);centre=false}}
addEventListener('wheel',()=>{wheel=tnow;byTouch=false},{passive:true});
// finger.play: палец начал с велюра и водит по жемчугу. Если с кнопки или ползунка, жемчуг не трогаем
addEventListener('touchstart',e=>{const t=e.touches[0];byTouch=true;if(gal){finger=null;return}finger={play:e.touches.length===1&&!e.target.closest('button,a,input,textarea,label,.step,.range')};if(finger.play)poke(t,true)},{passive:true});
addEventListener('touchmove',e=>{if(finger?.play)poke(e.touches[0])},{passive:true});
for(const n of['touchend','touchcancel'])addEventListener(n,e=>{still=0;if(!e.touches.length){finger=null;P.hand.on=false}},{passive:true});
const FIELD='input:not([type=range]),textarea';
addEventListener('focusin',e=>{if(e.target.matches?.(FIELD))hold=true});addEventListener('focusout',()=>{if(hold)setTimeout(()=>{if(document.activeElement?.matches(FIELD))return;jump(goal);hold=false},90)});

// ---------- указатель: рука, свет, след
let ptr={x:0,y:0,t:-9},trail=[],lastTrail=null;const world=(x,y)=>eye().un(x-W/2,y-H/2);
function poke(e,start){const x=e.clientX,y=e.clientY,[a,b]=world(x,y),h=P.hand;ptr={x,y,t:clock};cam.tx=clamp(x/W*2-1,-1,1);cam.ty=clamp(y/H*2-1,-1,1);const free=cur!==DATE&&cur!==ORDER||st.sent;autoAt=Math.max(autoAt,clock+4.5);tourAt=Math.max(tourAt,clock+4.5);if(start||!h.on){h.px=a;h.py=b;lastTrail=null}h.x=a;h.y=b;h.on=free&&!weak;if(!lastTrail)lastTrail=[a,b];else if(Math.hypot(a-lastTrail[0],b-lastTrail[1])>3){trail.push([lastTrail[0],lastTrail[1],a,b,30*H0(),.80]);lastTrail=[a,b]}}
addEventListener('pointermove',e=>{if(e.pointerType!=='touch')poke(e);drag(e)},{passive:true});
root.addEventListener('pointerleave',()=>{P.hand.on=false;cam.tx=cam.ty=0});
addEventListener('pointerdown',e=>{if(e.target.closest('button,a,input,label,#nav'))return;const[x,y]=world(e.clientX,e.clientY);P.wave(x,y,210,170*H0(),950);nudge(x,y)});
// щелчок рядом с большим шаром: он подпрыгивает
function nudge(x,y){for(const b of balls)if(Math.hypot(b.x-x,b.y-y)<b.r*1.15&&!b.q.length){const o={x:b.x,y:b.y,r:b.r,z:b.z-b.r};b.go({...o,h:Math.max(26,b.r*.55),T:.42,hit:()=>{P.wave(b.x,b.y,150+b.r,b.r*3+90,1100);cam.hit=b.r/150;b.go({...o,h:b.r*.12,T:.22})}})}}

// ---------- календарь: бусину можно перетащить
$('#days').addEventListener('pointerdown',e=>{const b=e.target.closest('.sel');if(!b||e.button)return;grab={id:e.pointerId,x:e.clientX,y:e.clientY,on:false};try{b.setPointerCapture(e.pointerId)}catch(q){}});
function nearDay(x,y){const M=months[mi];let b=null,bd=cal.p*.85;for(const d of M.days){const c=cell(d.k),q=Math.hypot(c.x-x,c.y-y);if(q<bd){bd=q;b=d}}return b}
function drag(e){if(!grab||e.pointerId!==grab.id)return;if(!grab.on){if(Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<7)return;grab.on=true;held=true;ball.gold.q=[];body.style.cursor='grabbing';mark()}const[x,y]=world(e.clientX,e.clientY);grab.wx=x;grab.wy=y}
function dragStep(dt){if(!grab?.on)return false;const b=ball.gold,k=1-Math.exp(-dt*16),r=goldR();b.x+=(grab.wx-b.x)*k;b.y+=(grab.wy-b.y)*k;b.z+=(r+58*H0()-b.z)*k;return true}
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(!grab||e.pointerId!==grab.id)return;const g=grab;grab=null;if(!g.on)return;held=null;body.style.cursor='';const d=nearDay(ball.gold.x,ball.gold.y);noClick=clock+.05;if(d&&d.s==='free')chooseDay(d,true);else refuse(d)});
let noClick=-1;
function refuse(d){const M=months[mi],home=M.days.find(q=>same(q.t,st.date));say(d?d.s==='busy'?`${dateOf(d.t)} уже занято, есть место рядом.`:`На ${dateOf(d.t)} уже не успеть.`:'Опустите бусину в пустую лунку.');if(!ready)return;if(d){const c=cell(d.k),r=goldR();P.wave(c.x,c.y,260,70*H0(),900);goldTo(home.k,{x:c.x,y:c.y,r,z:cal.Rc*.25,h:46*H0(),T:.26})}else goldTo(home.k);mark()}
let sayT=0;function say(t){const el=$('#calText');el.textContent=t;sayT=clock+3.2}
$('#days').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||clock<noClick)return;const d=months[mi].days[b.dataset.d-1];if(d.s==='free'){if(same(d.t,st.date)){goldTo(d.k);got(DATE)}else chooseDay(d,true)}else if(d.s==='busy')refuse(d);else say(`На ${dateOf(d.t)} уже не успеть.`)});
$('#prev').onclick=()=>flipMonth(-1);$('#nextM').onclick=()=>flipMonth(1);

// ---------- кнопки
{const a=$('#age');a.onfocus=()=>{auto=false;a.select()};a.oninput=()=>{const v=a.value=a.value.replace(/\D/g,'').slice(0,2);if(+v>0)setAge(+v,true)};a.onblur=ageText;a.onkeydown=e=>{if(e.key==='Enter')a.blur()}}
$('#less').onclick=()=>setAge(Math.max(1,st.age-1),true);$('#more').onclick=()=>setAge(st.age+1,true);
let wasAge=7;$('#noAge').onclick=()=>{if(st.age){wasAge=st.age;setAge(0,true)}else setAge(wasAge,true)};
$('#peek').onclick=()=>peek(!real,true);$('#ownWork').onclick=()=>setWork(st.work<0?0:-1,true);$('#ownFlavour').onclick=()=>setTaste(st.taste<0?0:-1,true);
for(const[id,k]of[['#idea','idea'],['#wish','wish']])$(id).addEventListener('input',e=>{st[k]=e.target.value.trim();keep()});
$('#toWorks').onclick=$('#headWorks').onclick=()=>openWorks();
for(const[id,s]of[['#less',-1],['#more',1]]){let t;const el=$(id),stop=()=>{clearTimeout(t);clearInterval(t)};el.addEventListener('pointerdown',()=>{t=setTimeout(()=>{t=setInterval(()=>setAge(Math.max(1,st.age+s),true),170)},420)});for(const n of['pointerup','pointerleave','pointercancel'])el.addEventListener(n,stop)}
$$('.next').forEach(b=>b.onclick=e=>{if(cur<0)return;auto=tour=false;got(cur);go(cur+1);if(!e.detail)focusTitle()});
const focusTitle=()=>{const h=secs[cur].querySelector('h1,h2');h.tabIndex=-1;h.focus({preventScroll:true})};
$('#book').onclick=()=>go(DATE);$('#home').onclick=()=>go(AGE);
$('#guests').addEventListener('input',e=>setGuests(+e.target.value));
$('#form').addEventListener('submit',send);$('#copy').onclick=async()=>{$('#copy').textContent=await copy()?'Скопировано':'Не вышло, выделите текст вручную'};$('#again').onclick=()=>{reopen();if(!ready)return;const o=cur;cur=-2;pick(o)};
let typed='',typedAt=0;
addEventListener('keydown',e=>{if(gal){if(e.key==='Escape')leaveWorks();return}wheel=tnow;byTouch=false;if(e.target.matches(FIELD)||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key,rng=e.target.matches('input[type=range]');
  if(cur===AGE&&/^\d$/.test(k)){if(clock-typedAt>1.1)typed='';typedAt=clock;typed=(typed+k).slice(-2);if(+typed>0)setAge(+typed,true);return}
  if(cur===AGE&&(k==='+'||k==='='||k==='-')){setAge(st.age+(k==='-'?-1:1),true);return}
  if(rng)return;if(k==='ArrowDown'||k==='ArrowRight'||k==='PageDown'||(k===' '&&e.target===body&&!e.shiftKey)){e.preventDefault();go(goal+1)}else if(k==='ArrowUp'||k==='ArrowLeft'||k==='PageUp'||(k===' '&&e.target===body)){e.preventDefault();go(goal-1)}else if(k==='Home'){e.preventDefault();go(0)}else if(k==='End'){e.preventDefault();go(LAST)}});
// палец вбок по сцене с тортами листает работы
let sw=null;addEventListener('touchstart',e=>{sw=(cur===CAKE||cur===TASTE)&&!gal&&!e.target.closest('button,a,label,textarea,input')?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});addEventListener('touchend',e=>{if(!sw)return;const t=e.changedTouches[0],dx=t.clientX-sw[0],dy=t.clientY-sw[1];if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.6)cur===CAKE?setWork(turn(dx<0?1:-1),true):setTaste((Math.max(0,st.taste)+(dx<0?1:-1)+CFG.tastes.length)%CFG.tastes.length,true);sw=null},{passive:true});

// ---------- жизнь в покое: кто-то подпрыгнет, кто-то блеснёт
const stars=[];let idleAt=3;
function idle(dt){if(calm||P.busy>30||clock<idleAt)return;idleAt=clock+1.0+R()*1.5;const vis=[];for(let i=0;i<P.n;i++)if(P.kind[i]<9&&!P.ty[i])vis.push(i);if(!vis.length)return;const pickOne=()=>vis[R()*vis.length|0];
  if(R()<.30){const i=pickOne();P.vb[i]=150+R()*90}for(let k=0;k<2;k++){let i=pickOne();for(let t=0;t<9&&P.col[i*6+3]<.5;t++)i=pickOne();if(stars.length<9)stars.push({i,t:-R()*.4,T:.55+R()*.5,s:.35+R()*.65})}}
function starRows(dt){const o=[];for(const s of stars){s.t+=dt;if(s.t<0)continue;const i=s.i,r=P.r[i],k=S.key,a=S.cam.a,V=[0,Math.sin(a),Math.cos(a)],h=[k[0]+V[0],k[1]+V[1],k[2]+V[2]],l=Math.hypot(...h),v=Math.sin(Math.min(1,s.t/s.T)*Math.PI)*s.s;o.push(P.x[i]+h[0]/l*r*.9,P.y[i]+h[1]/l*r*.9,P.z[i]+P.zb[i]+h[2]/l*r,v)}for(let k=stars.length;k--;)if(stars[k].t>=stars[k].T)stars.splice(k,1);return o}

// ---------- кадр
let data=new Float32Array(0),keys=new Float64Array(0),need=true,fadeAcc=0;
function tick(dt){clock+=dt;S.time=clock;scroll(dt);runLine();
  if(cur===AGE&&auto&&!calm&&clock>autoAt&&!P.busy){autoAt=clock+4.4;const k=SHOW.indexOf(st.age);setAge(SHOW[(k+1)%SHOW.length],false);jobs.push([AGE,()=>ageShape(SHOW[(k+2)%SHOW.length])]);if(!STEP)setTimeout(workJobs,1400)}
  if(cur===CAKE&&tour&&!calm&&clock>tourAt&&!asked.size){tourAt=clock+6.8;setWork((st.work+1)%CUT,false)}
  if(cur===TASTE&&realAt&&clock>realAt&&!asked.size)peek(true);if(pieT&&clock-pieT>.045)repie();if(sayT&&clock>sayT){sayT=0;$('#calText').textContent='Где лунка засыпана, день уже занят.'}
  if(beat&&clock>beat&&!calm){const s=L.stage;beat=clock+1.25;P.wave(s.x,s.y,150,330*L.U,1500);P.wave(s.x,s.y,210,330*L.U,1500,.17);cam.hit=.5;ball.gold.go({x:ball.gold.x,y:ball.gold.y,r:ball.gold.r1,h:20*H0(),T:.26})}
  if(P.hand.on&&clock-ptr.t>1.5&&!finger)P.hand.on=false;if(cur===DATE&&cal)cover();
  let on=velour(dt);on=lens(dt)||on;P.step(dt);on=on||P.busy>0;on=cakeStep(dt)||on;on=dimples(dt)||on;on=dragStep(dt)||on;on=(cur===GUESTS&&money(dt))||on;
  for(const b of balls){const x=b.x,y=b.y;if(b.step(dt)){on=true;const d=Math.hypot(b.x-x,b.y-y);if(b.z<b.r*1.06&&d>.6&&d<200&&S.grid[3]===0)trail.push([x,y,b.x,b.y,b.r*.52,.55])}}
  if(shine<1.3){shine+=dt;S.sweep=mix(-W*.95,W*.95,shine/1.15);on=true}else S.sweep=-1e5;
  if(hintAt&&clock>hintAt){hintAt=cur===AGE?clock+9:0;const b=$$('#nav button')[cur+1];if(b&&cur===AGE&&!calm){b.classList.remove('hint');void b.offsetWidth;b.classList.add('hint')}}
  idle(dt);if(stars.length||trail.length)on=true;if(fadeAcc>-90)on=true;return on}
function paintFrame(dt){const N=P.n+balls.length;if(data.length!==N*12){data=new Float32Array(N*12);keys=new Float64Array(N)}
  const s=Math.sin(S.cam.a),c=Math.cos(S.cam.a),yb=(CH-H/2)/Math.max(.2,S.cam.k)*1.7+400;let n=0;const zb=D*.90;for(let i=0;i<P.n;i++){if(P.y[i]>yb||P.y[i]*s+(P.z[i]+P.zb[i])*c>zb)continue;keys[n++]=Math.round((P.y[i]*s+(P.z[i]+P.zb[i])*c+20000)*16)*4096+i}
  balls.forEach((b,j)=>{if(b.y*s+b.z*c>zb)return;keys[n++]=Math.round((b.y*s+b.z*c+20000)*16)*4096+P.n+j});const K=keys.subarray(0,n).sort();
  for(let q=0;q<n;q++){const i=K[q]%4096;i<P.n?P.row(data,q*12,i):balls[i-P.n].row(data,q*12)}
  const list=cakes.filter(c=>c.al>0);for(const q of list){const d=Math.round((q.y*s+q.z*c+8+20000)*16)*4096;let a=0,b=n;while(a<b){const m=a+b>>1;K[m]<d?a=m+1:b=m}q.at=a}list.sort((a,b)=>a.at-b.at);
  let fade=0;if(trail.length)fadeAcc=60;if(fadeAcc>-90){const v=dt*(P.busy>200?190:74);fadeAcc-=dt*30;fadeSum+=v;fade=Math.floor(fadeSum);fadeSum-=fade}
  S.trail=fadeAcc>-90;GL.draw(S,data,n,list,starRows(dt),trail,fade);trail=[]}
let fadeSum=0,prev=0,hintAt=7;
// Видеокарта отстаёт: сначала меньше точек, потом без перелётов
const lag=[];let was=null,fixed=false;function pace(raw){if(raw>1.5)return;lag.push(raw);if(lag.length>40)lag.shift();const last=lag.slice(-6),bad=last.length>5&&last.filter(v=>v>.085).length>4,avg=lag.reduce((a,b)=>a+b,0)/lag.length;
  if(bad){lag.length=0;if(dpr>.65){dpr=.6;GL.resize(W,CH,dpr);need=true}else if(!weak){weak=calm=P.still=true;line=[];P.hand.on=false;P.waves=[];relay(cur);body.dataset.tone=skin(cur).tone;vel.base=lin(skin(cur).hex);vel.fr=[];shine=9;speak();if(cur===DATE)$('#cal').classList.add('on');need=true}}
  else if(lag.length>=40){if(was){if(avg>was.avg*.88){dpr=was.dpr;fixed=true;GL.resize(W,CH,dpr);need=true}was=null}else if(!fixed&&avg>.026&&dpr>.9){was={avg,dpr};dpr=Math.max(.85,dpr*.78);GL.resize(W,CH,dpr);need=true}lag.length=0}}
let drew=false;
function frame(t){requestAnimationFrame(frame);if(!ready||!GL.ok)return;const raw=(t-prev)/1000;prev=t;if(document.hidden)return;if(drew)pace(raw);const dt=Math.min(raw,.045),on=tick(dt);drew=on||need||GL.dirty;if(drew){need=GL.dirty=false;paintFrame(dt)}}

// ---------- запуск
function settle(){store.clear(); // после смены размера всё встаёт на новые места без перелёта
  layout();GL.resize(W,CH,dpr);thread();if(cur<0)return;relay(cur);need=true}
// собирает сцену i сразу на месте
function relay(i){const put=f=>P.to(P.match(f)),seatNow=c=>{const s=seat(i===TASTE&&real?ASIDE:i,c);for(const k in s)ball[k].put(...s[k]);L.balls=Object.values(s)};cakes=[];S.grid[3]=0;S.dimples.fill(0);fit(i);let c=camera(0),g=null;
  if(i===AGE){ageForm=ageShape();put(ageForm);g=ageGold(ageForm)}
  if(i===CAKE){const q=wk=work(st.work);c=q.c;put(q.f);cakes=q.list.map(p=>({...p,al:1,z:0,sq:1,t:9,T:.4,out:0,hit:1}));g=goldByCake(q)}
  if(i===TASTE){if(real){const q=kut=cutOf(st.taste);c=q.c;cam.a1=q.a;put(q.f);cakes=q.list.map(p=>({...p,al:1,z:0,sq:1,t:9,T:.4,out:0,hit:1}));g=goldByCake(q)}else{cut=slice();put(cut);g=goldOnTop()}labels(true)}
  if(i===GUESTS){cake3=pie();put(cake3);g=goldMid()}
  if(i===MAKER){const s=L.stage,f=oneForm(),r=(L.tall?19:48)*(L.tall?1:Math.min(W/1440,H/900));put(f);hand(f.box);for(const c of cakes)c.t=9;g=[f.box.x1+r*(L.tall?1.7:1.6),f.box.y1-r,r]}
  if(i===DATE){cal=calGeo();press(false);calUI(false);put(busyForm());const d=months[mi].days.find(q=>same(q.t,st.date)),p=cell(d.k);ball.gold.put(p.x,p.y,goldR());ball.gold.z=goldR()-cal.Rc*.30}
  if(i===ORDER){if(st.sent){put(heartForm());g=[L.stage.x+(L.tall?0:W*.018),L.stage.y-(L.tall?6:14*L.U),(L.tall?20:44)*(L.tall?1:Math.min(W/1440,H/900))]}else{const f=orderForm(),q=f.dot;put(f);g=[q.x,q.y,Math.max(L.tall?9:22*L.U,q.r)]}}
  seatNow(c);if(g)ball.gold.put(...g);cam.t=1;cam.a=cam.a1;cam.k=cam.k1}
function fill(){for(const e of $$('[data-cfg]'))e.textContent=CFG[e.dataset.cfg];for(const a of $$('[data-tel]')){a.href='tel:'+CFG.phone.replace(/[^\d+]/g,'');a.setAttribute('aria-label',`Позвонить и сделать заказ: ${CFG.phone}`)}$('#grams').textContent=CFG.grams;$('#priceNote').textContent=`${rub(CFG.price)} за килограмм${CFG.sample?', цена для примера':''}`;$('#calNote').hidden=!CFG.sample;$('#left').textContent=(M=>`В ${IN[M.m]} свободно ${M.free.length} ${plural(M.free.length,['день','дня','дней'])}${CFG.sample?', занятость для примера':''}`)(months[0]);
  $$('.words').forEach(e=>{const t=e.textContent;e.dataset.t=t;words(e,t)});$$('.sc').forEach(s=>s.querySelectorAll('.up').forEach((e,i)=>e.style.setProperty('--n',i)));
  CFG.tastes.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',t.name);for(const[c,v]of[['long',t.name],['short',t.nav[0].toUpperCase()+t.nav.slice(1)]]){const q=document.createElement('span');q.className=c;q.textContent=v;b.append(q)}b.style.setProperty('--dot',t.dot);b.onclick=()=>setTaste(i,true);$('#tastes').append(b)});
  $('#idea').value=st.idea;$('#wish').value=st.wish;$('#who').value=st.who;$('#contact').value=st.contact;for(const[id,k]of[['#who','who'],['#contact','contact']])$(id).addEventListener('input',e=>{st[k]=e.target.value;$('#err').textContent='';e.target.classList.remove('bad')});
  if(st.date){st.date=new Date(st.date);const j=months.findIndex(m=>m.free.some(d=>same(d.t,st.date)));if(j<0)st.date=null;else mi=j}ageText();workText();tasteText();guestText();shown=cost(st.guests);$('#price').textContent=rub(shown)}
async function start(d){recall(d||{});fill();if(st.got.includes(AGE))auto=false;if(st.got.includes(CAKE))tour=false;
  const ok=GL.init();if(!ok)return flat();
  try{await Promise.all([document.fonts.load('800 100px Rubik','0123456789').catch(()=>{}),document.fonts.load('700 40px Rubik','Торт').catch(()=>{}),GL.load('velour','img/velour.webp',{mask:true})])}catch(e){return flat()}
  P.still=calm;P.init(W0()<700?1350:1700);layout();lw=W;lh=H;GL.resize(W,CH,dpr);buildNav();P.to(hidden());ready=true;
  setTimeout(()=>bring(st.work),STEP?0:600);
  history.scrollRestoration='manual';const h=['age','cake','taste','guests','maker','date','order'].indexOf(location.hash.slice(1)),i=d?.cur>0?d.cur:h>0?h:Math.round(prog());goal=clamp(i,0,LAST);body.classList.add('go');pick(goal);jump(goal);if(location.hash==='#works')setTimeout(()=>openWorks(false),500);
  if(/[?&](step|dev)/.test(location.search))Object.assign(window,{go,P,st,S,L,cam,setWork,setTaste,setGuests,setAge,openWorks,leaveWorks,relay:()=>{settle();need=true},timeAll:()=>{const o=[];for(let k=-1;k<CFG.works.length;k++){fit(CAKE);const t=performance.now();build(item(k),5+k);o.push(Math.round(performance.now()-t))}return o.join(' ')},cakes:()=>cakes,CFG,GLtex:k=>GL.tex[k]?.t,scene:()=>({cur,goal,busy:P.busy,clock,U:L.U,awake:P.awake,cal,L,W,H,dpr,weak})});
  if(STEP)window.step=(ms,draw=true)=>{for(let t=0;t<ms;t+=1000/60)need=tick(1/60)||need;if(draw)paintFrame(1/60)};else requestAnimationFrame(t=>{prev=t;frame(t)})}
const W0=()=>root.clientWidth;
function hidden(){const f=P.form();for(let i=0;i<P.n;i++){f.x[i]=(Math.random()-.5)*W;f.y[i]=CH+300;f.z[i]=P.r[i]}return f}
let rs=0,lw=0,lh=0;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{if(!ready)return;const w=root.clientWidth,h=$('#app').clientHeight;if(gal){W=w;shelf();return}if(hold||(w===lw&&Math.abs(h-lh)<2))return;lw=w;lh=h;settle();if(!hold)jump(goal)},120)});
addEventListener('hashchange',()=>{const i=['age','cake','taste','guests','maker','date','order'].indexOf(location.hash.slice(1));if(i>=0)go(i)});
// без WebGL: те же шаги на спокойном фоне, вместо жемчуга крупная цифра и простые рисунки
function flat(){body.classList.add('flat','go');W=root.clientWidth;H=$('#app').clientHeight;D=1600;L.tall=W/H<.95;L.keep=[];L.U=1;buildNav();const pic=document.createElement('div');pic.className='flatpic';pic.setAttribute('aria-hidden','true');$('#app').prepend(pic);
  const show=i=>{cur=i;body.dataset.scene=i;if(i>=DATE&&!st.date)st.date=suggest(months[mi]).t;if(i===ORDER)summary();dateText();fit(i);hush();secs[i].classList.add('on');body.dataset.tone=skin(i).tone;body.style.setProperty('--flat',skin(i).hex);nav();$('#cal').classList.toggle('on',i===DATE);$('#book').classList.toggle('off',i>=DATE);pic.innerHTML='';
    if(i===DATE){cal=calGeo();calUI(false)}else if(i===CAKE&&st.work<0)pic.textContent='?';else if(i===CAKE){const m=new Image,p=CFG.photos.some(p=>p.id===now().id);m.src=p?`img/g/${now().id}.webp`:`img/${now().parts[0].img}.webp`;m.className='print';pic.append(m)}else if(i===TASTE){const c=document.createElement('div');c.className='flatcut';for(const[,hex,h]of[...taste().layers].reverse()){const e=document.createElement('i');e.style.cssText=`background:${hex};flex:${h}`;c.append(e)}pic.append(c)}
    else pic.textContent=i===AGE?st.age||'♥':i===GUESTS?st.guests:i===MAKER?1:st.sent?'♥':st.date.getDate()};
  flatShow=i=>{show(i);goal=i;jump(i)};const g=i=>{goal=clamp(i,0,LAST);show(goal);jump(goal)},again=()=>show(cur);$$('#nav button').forEach((b,i)=>b.onclick=()=>g(i));$$('.next').forEach(b=>b.onclick=()=>{got(cur);g(cur+1)});$('#book').onclick=()=>g(DATE);$('#home').onclick=()=>g(AGE);
  document.addEventListener('click',e=>{if(e.target.closest('#less,#more,#thumbs button,#ownWork,#ownFlavour,#tastes button,#prev,#nextM,#form button,#again'))setTimeout(again,30)});$('#guests').addEventListener('input',again);addEventListener('resize',()=>{W=root.clientWidth;H=$('#app').clientHeight;L.tall=W/H<.95;thread();again()});
  let c=-1;const loop=()=>{requestAnimationFrame(loop);clock=performance.now()/1000;const i=clamp(Math.round(prog()),0,LAST);if(i!==c&&!hold){c=i;if(i!==cur)show(i)}};show(0);loop()}
const h=window.claude?.hot;h?.ready?h.ready(start):start(h?.data);
}
