'use strict';
{
const ME=document.currentScript.src,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement,body=document.body;
const STEP=location.search.includes('step');
// calm: без перелётов, сразу готовая картинка. weak: видеокарта не тянет, тогда calm включается сам
let calm=matchMedia('(prefers-reduced-motion:reduce)').matches,weak=false;
// телефону хватает картинок поменьше, они лежат в img/s
const LITE=Math.min(screen.width,screen.height)<=520;
// Safari и всё, что на айфоне: картинки расшифровываем на странице, в отдельном потоке отдаём только формы
const APPLE=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome\/|Chromium/.test(navigator.userAgent);
const RED='#c40d1e',PINK='#f0b9be',SKY='#a5c0e4',WINE='#56091a';
const AGE=0,CAKE=1,TASTE=2,GUESTS=3,ORDER=4,LAST=4;
const plural=(n,[a,b,c])=>{const m=n%100,k=n%10;return m>10&&m<20?c:k===1?a:k>1&&k<5?b:c},years=n=>n?`${n} ${plural(n,['год','года','лет'])}`:'без цифры',guestsOf=n=>`${n} ${plural(n,['гость','гостя','гостей'])}`;
const rub=n=>n.toLocaleString('ru-RU').replace(/\s/g,' ')+' ₽',kilos=g=>(Math.round(g*CFG.grams/100)/10).toString().replace('.',',')+' кг',cost=g=>Math.round(g*CFG.grams/1000*CFG.price/10)*10;

// ---------- заказ. got: шаги, где гость что-то выбрал сам. Остальное в заявку не попадает
const st={age:7,work:0,taste:0,guests:12,got:[],idea:'',wish:'',who:'',contact:'',sent:false};
// work и taste равны -1, когда гость описывает своё
const MINE={own:true,title:'Свой вариант',nav:'свой вариант',velour:PINK,...CFG.own?.cake},MYTASTE={own:true,name:'Свой вкус',nav:'свой вкус',dot:'#fff',...CFG.own?.taste};
const item=k=>k<0?MINE:CFG.works[k],flavour=k=>k<0?MYTASTE:CFG.tastes[k],now=()=>item(st.work),taste=()=>flavour(st.taste);
const chosen=i=>st.got.includes(i),orderPick=()=>chosen(CAKE)?st.work:-1;
const short=t=>{const n=L.tall||H<520?22:34;return t.length>n?t.slice(0,n-2).replace(/[\s,.]+\S*$/,'').replace(/([\s,.]+\S{1,2})+$/,'')+'…':t};
const keep=()=>{try{const{who,contact,sent,...o}=st;localStorage.setItem('drazhe2',JSON.stringify(o))}catch(e){}window.claude?.hot?.snapshot(()=>({v:2,st,cur}))};
const recall=d=>{try{localStorage.removeItem('drazhe');const o=d?.v===2?d.st:JSON.parse(localStorage.getItem('drazhe2')||'null');if(o)for(const k in st)if(o[k]!==undefined)st[k]=o[k]}catch(e){}st.sent=false;st.got=(Array.isArray(st.got)?st.got:[]).filter(i=>i>=0&&i<ORDER);st.work=clamp(st.work|0,-1,CFG.works.length-1);st.taste=clamp(st.taste|0,-1,CFG.tastes.length-1);st.age=clamp(st.age|0,0,99);st.guests=clamp(st.guests|0,4,60)};
const got=i=>{if(i<0)return;if(!st.got.includes(i))st.got.push(i);nav();keep()};

// ---------- экран
let W=1,H=1,CH=1,cur=-1,goal=0,clock=0,ready=false,D=1600;const L={keep:[],balls:[]},secs=$$('.sc');
const S={cam:{a:0,k:1,d:1600,x:0,y:0,r:0},par:[0,0],sun:[-.504,-.458,.733],key:[-.50,-.46,.73],time:0,sweep:-1e5,shift:0,U:1,col:new Float32Array(12),front:new Float32Array(12),tile:560,fronts:0,trail:false};
const eyeAt=a=>camera(a,D);
function layout(){
  W=Math.max(320,root.clientWidth);H=$('#app').clientHeight;CH=GL.cv.clientHeight||H;const tall=L.tall=W/H<.95;D=clamp(H*1.78,1150,2600);S.cam.d=D;S.cam.y=(H-CH)/2;L.W=W;L.H=H;L.cw=W;L.cy1=CH-H/2;tops.clear();
  L.keep=tall?[[-W/2,-H/2,-W/2+150,-H/2+62],[W/2-172,-H/2,W/2,-H/2+62]]:[];fit(AGE);
  const h=tall?L.stage.h*.94:L.stage.h,a7=Shapes.glyphs[7].area*(h/71)**2;L.U=S.U=clamp(Math.sqrt(1.30*a7/(.82*P.unit)),.46,1.9);P.scale(L.U);S.tile=470*clamp(L.U,.72,1.5);
  const col=Math.min(W*.41,660)+Math.max(20,W*.05)+18;
  if(!tall)L.keep=[[-W/2,-H/2+84,-W/2+col,H/2-70],[-W/2,-H/2,-W/2+360,-H/2+84],[W/2-510,-H/2,W/2,-H/2+84],[-440,H/2-78,440,H/2]];
  L.corner=tall?null:[W/2+16*L.U,H/2+20*L.U,Math.round(250*clamp((W-860)/480,.30,1)),-1];L.heap=L.corner}
// на телефоне жемчугу достаётся всё место над словами своей сцены. k: какой торт или вкус, если не тот, что выбран
function fit(i,k){L.sx0=-W/2-14;L.sx1=W/2+14;L.sy0=-H/2-14;if(!L.tall){L.stage={x:W*.168,y:-H*.006,w:W*.47,h:H*.70};L.unit=H;L.sy1=H/2+14;return}
  const t=62,b=clamp(topOf(i,k)-12,H*.24,H*.62);L.stage={x:0,y:(t+b)/2-H/2,w:Math.min(W-40,680),h:b-t};L.unit=L.stage.h*1.26;L.sy1=b-H/2-6;L.keep[2]=[-W/2,L.sy1+4,W/2,H]}
// Верх слов. У каждого торта и вкуса текст своей длины, поэтому меряем их на невидимой копии сцены: тогда форму можно сложить заранее
const tops=new Map(),copies=[];
function topOf(i,k){if(i===ORDER)summary();const id=i+'|'+(i===AGE?!st.age:i===CAKE?`${k??st.work}|${st.age}`:i===TASTE?k??st.taste:i===ORDER?st.sent+$('#sum').dataset.t:'');let v=tops.get(id);
  if(v===undefined){let s=secs[i];if(i===CAKE||i===TASTE){if(!copies[i]){const c=copies[i]=s.cloneNode(true);c.inert=true;c.classList.remove('on');c.setAttribute('aria-hidden','true');for(const e of c.querySelectorAll('[id]'))e.removeAttribute('id');s.parentNode.append(c)}s=copies[i];(i===CAKE?tellWork:tellTaste)(s,k??(i===CAKE?st.work:st.taste))}
    v=s.firstElementChild.getBoundingClientRect().top;tops.set(id,v)}return v}
let dpr=Math.min(devicePixelRatio||1,2);

// ---------- формы. Складывает их отдельный поток (forge.js), страница только запускает перелёты
const WHERE={age:AGE,work:CAKE,slice:TASTE,cut:TASTE,pie:GUESTS,order:ORDER,heart:ORDER,gal:ORDER},store=new Map();
// что сложить: call это функция из shapes.js и её аргументы, wrap дополняет готовую форму
const PLAN={
  age:n=>{const b=ageBox();return{call:n?['digits',String(n),b.x,b.y,b.w,b.h,{seed:3}]:['heartForm',b.x,b.y,Math.min(b.w*.84,b.h*.96)]}},
  work:k=>cakePlan(item(k),5+k),cut:k=>cakePlan(flavour(k).cut,40+k),order:k=>cakePlan(item(k),90+k,true),slice:k=>slicePlan(k),pie:n=>piePlan(n),
  heart:()=>{const s=L.stage;return{call:['heartForm',s.x+(L.tall?0:W*.018),s.y+(L.tall?0:-H*.01),Math.min(L.tall?Math.min(s.w*.86,s.h):Math.min(H*.66,W*.40),2*Math.sqrt(P.unit*L.U*L.U*.80/2.6))]}}, // не больше, чем хватит жемчуга
  // под галереей жемчуг лежит только на полях, чтобы не мешать словам и фотографиям
  gal:()=>{L.sy1=H/2+14;const m=Math.max(20,W*.05)-6;return{call:['aside',[[-W/2+m,-H/2,W/2-m,H/2+20]],L.tall?0:110]}}};
const idOf=(kind,k)=>`${kind} ${k} ${W}x${H}`+(L.tall?' '+Math.round(topOf(WHERE[kind],k)):''),has=(kind,k)=>store.has(idOf(kind,k));
// задание вместе с размерами: L на время становится таким, как в нужной сцене
function spec(kind,k){const i=WHERE[kind],was={...L},zones=L.keep.slice();fit(i,kind==='order'?undefined:k);const w=kind==='cut'?flavour(k).cut:kind==='work'||kind==='order'?item(k):null;
  L.balls=Object.values(seat(kind==='cut'?ASIDE:kind==='gal'?WALL:i,eyeAt(w?tiltOf(w):0)));L.heap=L.corner;const p=PLAN[kind](k);
  p.L={a:p.a||0,D};for(const n of['tall','W','H','U','cw','cy1','sx0','sx1','sy0','sy1','balls','heap','stage','unit'])p.L[n]=L[n];p.L.keep=L.keep.map(z=>[...z]);Object.assign(L,was);L.keep=zones;return p}
const wrap=(p,f)=>p.wrap?p.wrap(f):f,put=(id,v)=>{if(store.size>70)store.delete(store.keys().next().value);store.set(id,v);return v};
const make=(kind,k)=>{const p=spec(kind,k);return wrap(p,Shapes[p.call[0]]({...p.L,cam:eyeAt(p.L.a)},...p.call.slice(1)))};
const form=(kind,k)=>{const id=idOf(kind,k);return store.get(id)||put(id,make(kind,k))};
let smith=null,task=null,tasks=[],serial=0,resting=false;const calls=new Map(),idleRun=self.requestIdleCallback?f=>requestIdleCallback(f,{timeout:900}):f=>setTimeout(f,60);
// then зовём, когда форма готова: такое задание идёт без очереди, а прежние такие же уже не нужны
function ask(kind,k,then){const id=idOf(kind,k);if(store.has(id)){then?.();return}if(then)tasks=tasks.filter(t=>t.kind!==kind||!t.then.length||t.id===id);
  let j=task?.id===id?task:tasks.find(t=>t.id===id);if(!j)tasks.push(j={id,kind,k,then:[]});if(then)j.then.push(then);toil()}
// заранее, пока гость смотрит на сцену: всё, что может понадобиться следующим
const ahead=list=>{tasks=tasks.filter(t=>t.then.length);for(const q of list)ask(...q)};
function toil(){if(task||!tasks.length)return;const n=tasks.findIndex(t=>t.then.length);
  if(smith){task=tasks.splice(Math.max(0,n),1)[0];task.p=spec(task.kind,task.k);task.n=++serial;task.late=setTimeout(dismiss,2500);smith.postMessage({id:task.n,call:task.p.call,L:task.p.L});return}
  if(n>=0){const j=tasks.splice(n,1)[0];put(j.id,make(j.kind,j.k));j.then.forEach(f=>f());toil();return}
  if(resting)return;resting=true;idleRun(()=>{resting=false;if(P.busy>60||P.hand.on){setTimeout(toil,400);return}const j=tasks.shift();if(j&&!store.has(j.id))put(j.id,make(j.kind,j.k));toil()})}
function hire(n){if(STEP)return;try{const w=smith=new Worker(new URL('forge.js?'+(ME.split('?')[1]||''),ME));w.onerror=w.onmessageerror=dismiss;
  w.onmessage=({data:m})=>{if('ok'in m){if(!m.ok)dismiss();return}const c=calls.get(m.id);if(c){calls.delete(m.id);m.v?c[0](m.v):c[1]();return}if(task?.n!==m.id)return;const j=task;clearTimeout(j.late);task=null;put(j.id,m.v?wrap(j.p,m.v):make(j.kind,j.k));j.then.forEach(f=>f());toil()};
  w.postMessage({init:n});if(APPLE)return;const here=GL.decode;GL.decode=(url,o,wait)=>smith?new Promise((ok,no)=>{const id=++serial;calls.set(id,[ok,no]);smith.postMessage({id,pic:new URL(url,document.baseURI).href,o})}).catch(()=>here(url,o,wait)):here(url,o,wait)}catch(e){smith=null}}
// поток не ответил: дальше складываем здесь
function dismiss(){if(!smith)return;smith.terminate();smith=null;for(const c of calls.values())c[1]();calls.clear();if(task){clearTimeout(task.late);tasks.unshift(task);task=null}toil()}
// ---------- велюр: новый цвет задувается из точки, как из краскопульта
const vel={base:lin(RED),fr:[]};
function spray(hex,x=0,y=0,T=1.12,reach=0,r0=0){const rgb=lin(hex),last=vel.fr.length?vel.fr[vel.fr.length-1].rgb:vel.base;if(last.every((v,i)=>Math.abs(v-rgb[i])<.002))return;
  if(calm||!T){vel.base=rgb;vel.fr=[];return}if(vel.fr.length>2){vel.base=vel.fr[0].rgb;vel.fr.shift()}vel.fr.push({rgb,x,y,t:0,T,w:clamp(W*.13,90,210),r0,R:reach||Math.hypot(W,CH)*.5+Math.hypot(x,y)})}
function velour(dt){for(const f of vel.fr)f.t+=dt;while(vel.fr.length&&vel.fr[0].t>=vel.fr[0].T){vel.base=vel.fr[0].rgb;vel.fr.shift()}
  S.fronts=vel.fr.length;S.col.set(vel.base,0);for(let i=0;i<3;i++){const f=vel.fr[i];S.col.set(f?f.rgb:vel.base,3+i*3);const u=f?f.t/f.T:0;S.front.set(f?[f.x,f.y,f.r0-f.w*1.2+(f.R-f.r0+f.w*3.2)*Math.pow(u,1.2),f.w]:[0,0,-1e5,1],i*4)}return vel.fr.length>0}

// ---------- камера
const cam={a:0,k:1,a0:0,k0:1,a1:0,k1:1,t:1,T:1,sw:0,hit:0,mx:0,my:0,tx:0,ty:0};
function look(a,k=1,T=1.35,sw=0){cam.a0=cam.a;cam.k0=cam.k;cam.a1=a;cam.k1=k;cam.t=0;cam.T=calm?.001:T;cam.sw=sw}
function lens(dt){let on=false;if(cam.t<1){cam.t=Math.min(1,cam.t+dt/cam.T);const u=cam.t,e=u*u*u*(u*(u*6-15)+10);cam.a=mix(cam.a0,cam.a1,e);cam.k=mix(cam.k0,cam.k1,e)*(1-Math.abs(cam.sw)*1.6*Math.sin(Math.PI*u)**2);S.cam.r=cam.sw*Math.sin(Math.PI*u)**2;on=true}else S.cam.r=0;
  if(cam.hit>.002){cam.hit*=Math.exp(-dt*7);on=true}else cam.hit=0;const k=1-Math.exp(-dt*5),dx=(cam.tx-cam.mx)*k,dy=(cam.ty-cam.my)*k;cam.mx+=dx;cam.my+=dy;if(Math.abs(cam.tx-cam.mx)+Math.abs(cam.ty-cam.my)>.004)on=true;
  S.cam.a=cam.a+cam.my*.016;S.cam.k=cam.k*(1+cam.hit*.012);S.par[0]=-cam.mx*.075;S.par[1]=-cam.my*.06;
  const nz=(x,y,z)=>{const l=Math.hypot(x,y,z);return[x/l,y/l,z/l]};S.sun=nz(-.55+cam.mx*.14,-.50+cam.my*.12,.80);S.key=nz(-.52+cam.mx*.42,-.47+cam.my*.34,.74);return on}
const eye=()=>{const c=Math.cos(S.cam.a),s=Math.sin(S.cam.a),k=S.cam.k;return{un(x,y){x/=k;y/=k;const q=y*D/(c*D+y*s);return[x*(D-q*s)/D,q]}}};

// ---------- вбок. На телефоне сцена едет за пальцем, а когда сменилась, велюр уезжает дальше в ту же сторону и увозит прежний жемчуг.
// way: куда идём, 1 вперёд, -1 назад, 0 смена без направления
const SWIPE=matchMedia('(pointer:coarse)').matches,slide={p:0,hold:false,t:1,d:0,e:0,T:.66};let way=0;
// сдвиг пальцем переносим с камеры на сами предметы, чтобы дальше они летели с того места, где их видно
function travel(){const p=slide.p,k=S.cam.k,s=Math.sin(S.cam.a),c=Math.cos(S.cam.a),q=(y,z)=>D/(D-y*s-z*c)*k;slide.p=0;slide.hold=false;S.cam.x=0;
  if(p){for(let i=0;i<P.n;i++)P.x[i]+=p/q(P.y[i],P.z[i]+P.zb[i]);for(const o of[...balls,...cakes])o.x+=p/q(o.y,o.z);for(const f of vel.fr)f.x+=p;S.shift-=p/k}
  slide.t=slide.e=0;slide.d=way*W*.62}
function carry(dt){let on=false;if(slide.t<1){slide.t=Math.min(1,slide.t+dt/slide.T);const e=1-(1-slide.t)**3,ds=slide.d*(e-slide.e);slide.e=e;S.shift+=ds;for(let i=0;i<P.n;i++)if(P.ty[i]&&!P.go[i])P.x[i]-=ds;for(const c of cakes)if(c.out)c.x-=ds;on=true}
  if(!slide.hold&&slide.p){slide.p*=Math.exp(-dt*13);if(Math.abs(slide.p)<.4)slide.p=0;on=true}if(S.cam.x!==slide.p){S.cam.x=slide.p;on=true}return on}
// слова уходят и приходят вбок: d это сторона, где они прячутся
const aim=(s,d)=>{for(const[k,v]of[['--dx',d*56+'px'],['--dy','0%'],['--uy','0px'],['--dr','0deg'],['--do','0'],['--wo','visible']])d?s.style.setProperty(k,v):s.style.removeProperty(k)};
// палец сдвинул слова: отпускаем их, on значит вернуть на место плавно
function loose(s,on){if(!s?.style.transform)return;if(on){s.style.transition='transform .42s var(--ease)';s.style.transform='translateX(0)'}setTimeout(()=>{if(!(slide.hold&&s===secs[cur]))s.style.transform=s.style.transition=''},on?440:330)}

// ---------- торты
let cakes=[];
const lift=()=>{for(const c of cakes)if(!c.out){if(c.t<0)c.al=0;c.out=1;c.t=0;c.z0=c.z}};
function drops(list,o={}){lift();
  list.forEach((c,i)=>cakes.push({...c,al:calm?1:0,z:calm?0:900,sq:1,t:calm?9:-(o.delay||0)-(i?.10+i*.11:0),T:c.card?.46:.40,out:0}))}
function cakeStep(dt){let on=false;for(const c of cakes){
    if(c.out){if(c.z0>240){c.al-=dt*10;if(c.al<=0||calm)c.dead=1;on=true;continue}c.t+=dt;const u=Math.min(1,c.t/.42);c.z=c.z0+u*u*1100;c.sq=1+.10*Math.sin(Math.min(1,u*3)*Math.PI)*(u<.33?-1:1)*(u<.33?1:0);c.al=1-smooth(.55,1,u);if(u>=1||calm)c.dead=1;on=true;continue}
    if(c.t>3)continue;if(!GL.tex[c.img]?.t){on=on||asked.has(c.img);continue}c.t+=dt;on=true;if(c.t<0){c.al=0;continue}const u=Math.min(1,c.t/c.T);c.al=smooth(0,.25,u);c.z=900*(1-u*u);if(u>=1){c.z=0;const q=c.t-c.T;c.sq=1-.085*Math.exp(-q*6.5)*Math.cos(q*23);if(!c.hit){c.hit=1;cam.hit=c.soft?.35:1;P.wave(c.x,c.y,c.soft?150:300,c.rx*(c.soft?3.4:2.6),1500);c.sq=.93}}}
  if(cakes.some(c=>c.dead))cakes=cakes.filter(c=>!c.dead);P.solids=cakes.filter(c=>!c.out).map(c=>c.hh?{x:c.x,y:c.y,w:c.rx+4*L.U,h:c.hh+4*L.U}:{x:c.x,y:c.y,r:c.rx+4*L.U});return on}
// Картинки берём по одной: ту, что на сцене, и соседние. Лишние видеокарта не держит.
// Пришла картинка, а жемчуг ещё летит: ждём, пока сядет, и только потом расшифровываем её и отдаём видеокарте. Торт, которого уже ждут на сцене, не задерживаем
const asked=new Set,gates=[],pics=w=>w.own?[]:w.card?['g/'+w.id]:w.parts.map(p=>p.img),lull=p=>new Promise(open=>gates.push({p,open}));
const bring=k=>fetchPics(item(k));
function fetchPics(w){for(const p of pics(w)){if(GL.tex[p]?.t){GL.tex[p].use=performance.now();continue}if(asked.has(p))continue;asked.add(p);
  GL.load(p,`img/${LITE?'s/':''}${p}.webp`,{wait:()=>lull(p)}).then(()=>lull(p)).then(()=>{GL.put(p);need=true;GL.trim(new Set([...pics(now()),...cakes.map(c=>c.img)]),L.tall?6:10)}).catch(()=>{}).finally(()=>asked.delete(p))}}
function openGate(){if(!gates.length)return;const n=gates.findIndex(g=>cakes.some(c=>c.img===g.p&&!c.out));if(n<0&&(P.busy>20||cam.t<1))return;gates.splice(Math.max(0,n),1)[0].open()}
// цвета жемчуга под торт: [основной, второй, вместо серебра, вместо золота]
const dyes=new Map(),dye=v=>v==='gold'?GOLD:v==='silver'?SILVER:dyes.get(v)??(dyes.set(v,paint(v,0,.08,.9)),dyes.get(v)),satin=v=>{const k='~'+v;if(!dyes.has(k))dyes.set(k,paint(v,.60,.34,.55));return dyes.get(k)};
function dyeForm(f,w){if(!w.pearls)return f;const a=w.pearls.map(dye),b=(w.accent||w.pearls).map(dye);for(let i=0;i<P.n;i++)f.c[i]=(f.kind[i]<2&&f.zone[i]===1?b:a)[P.own[i]];return f}
const tiltOf=w=>(w.tilt||0)*Math.PI/180;
// Где стоит торт и какой узор вокруг него. heart: сцена заявки, там жемчуг складывается вокруг торта в сердце
function cakePlan(w,seed,heart=false){const a=tiltOf(w),c=eyeAt(a),s=L.stage;
  if(w.own){const q=L.tall?Math.min(s.w*.80,s.h*.92):Math.min(s.w*.80,H*.62);return{call:['sketch',s.x-(L.tall?0:W*.02),s.y+(L.tall?4:6),q],wrap:f=>({list:[],a:0,f,c:eyeAt(0),x:s.x,y:s.y,r:q*.5})}}
  // фото без вырезки ложится на велюр карточкой
  let parts=w.parts,un=L.unit,down=L.tall?4:14;const wide=L.tall?1.84:2.02;heart=heart&&!w.card;
  if(w.card){const[pw,ph]=w.card,z=Math.min(s.w*(L.tall?.84:.78)/pw,s.h*(L.tall?.80:.84)/ph);un=1;parts=[{img:'g/'+w.id,px:w.card,h:ph*z,ground:[.5,.5]}]}
  // сердце и торт в нём должны поместиться целиком: считаем, сколько они занимают вверх и вниз от основания торта
  else if(heart){const p=parts[0],r=wide*(p.wide||.86)*p.h*p.px[0]/p.px[1]*.5,c=Math.cos(a),up=Math.max(.96*r*c,(p.ground?.[1]??.9)*p.h),low=1.16*r*c;un=Math.min(s.w*.49/r,s.h*.98/(up+low));down=(up-low)/2*un}
  else un=Math.min(un*(L.tall?1:.96),s.w*(L.tall?.90:.80)/Math.max(...parts.map(p=>2*Math.abs(p.at?.[0]||0)+p.h*p.px[0]/p.px[1])));
  const aside=L.tall?0:W*(.018+(w.dx||0)),foot=p=>{const h=p.h*un,wd=h*p.px[0]/p.px[1],g=p.ground||[.5,.90];return{h,wd,g,x:(p.at?.[0]||0)*un+(g[0]-.5)*wd,y:((p.dy||0)+(p.at?.[1]||0))*un+(g[1]-.5)*h}},f0=heart?foot(parts[0]):{x:0,y:0};
  const list=parts.map(p=>{const{h,wd,g,x:u,y:v}=foot(p),sx=s.x+aside+u-f0.x,sy=s.y+down+v-f0.y,[x,y]=c.un(sx,sy),q=c.pr(x,y)[2];
    return{img:p.img,sx,sy,wd,h0:h,x,y,w:wd/q,h:h/q,ax:g[0],ay:g[1],rx:(p.wide||.86)*wd/q*.5,tall:(p.tall??.55)*h/q,flip:p.flip,soft:!!p.at,...(w.card?{rx:wd/2,hh:h/2,tall:7,card:Math.min(26,wd*.05)}:{})}});
  const m=list[0],U=L.U,ground=(u,v)=>c.un(m.sx+(u-m.ax)*m.wd,m.sy+(v-m.ay)*m.h0),poly=w.card?[[0,0],[1,0],[1,1],[0,1]].map(p=>ground(...p)):w.outline?.map(p=>ground(...p));
  const o={kind:w.card?'contour':heart?'heart':w.floor||'ring',x:m.x,y:m.y,r:m.rx,band:(w.band||(w.card?30:58))*U*(L.tall?.86:1),wide,poly,planets:w.planets||[],upper:.32,strays:heart?90:150,seed,solid:list.map(p=>p.hh?[p.x,p.y,p.rx,p.hh]:[p.x,p.y,p.rx]),near:list.slice(1).map(p=>[p.x,p.y,p.rx+9*U]),keep:w.marks?.length&&!L.tall?[[m.sx+(1-m.ax)*m.wd+6,m.sy-m.ay*m.h0,W/2,m.sy+(.86-m.ay)*m.h0]]:[]};
  return{a,call:['floor',o],wrap:f=>({list,a,f:dyeForm(f,w),c,x:o.x,y:o.y,r:o.r})}}

// ---------- шары
const ball={gold:new Ball(66,SATIN),blue:new Ball(150,BLUE),lilac:new Ball(54,LILAC),pin:new Ball(20,SILVER)};
const balls=[ball.gold,ball.blue,ball.lilac,ball.pin];
// места шаров по сценам в долях половины экрана и радиус. ASIDE: сцена вкуса с настоящим разрезом, WALL: примеры работ
const ASIDE=5,WALL=6,SEAT={big:[{blue:[.925,.90,150],lilac:[.955,.40,54],pin:[.80,.555,20]},{blue:[.985,.90,118],lilac:[1.0,.06,50],pin:[.84,.90,20]},{blue:[.965,.93,140],lilac:[.99,-.66,66],pin:[.80,.86,22]},{blue:[.99,.96,120],lilac:[.955,-.52,70],pin:[.86,.70,19]},{blue:[.965,.94,128],lilac:[.985,-.10,52],pin:[.80,.93,22]},{blue:[1.03,1.0,92],lilac:[.985,-.74,52],pin:[.80,.97,20]},{blue:[.965,.94,128],lilac:[1.0,-.20,52],pin:[.985,.50,20]}],
  small:[{blue:[1.03,.84,54],lilac:[.95,.44,22],pin:[.72,1.02,11]},{blue:[1.02,.78,46],lilac:[-.98,.62,30],pin:[.80,1.0,10]},{blue:[1.03,.92,50],lilac:[-1.0,.80,28],pin:[.90,.44,10]},{blue:[1.04,.92,48],lilac:[-1.0,.10,28],pin:[-.90,.62,10]},{blue:[1.04,.90,42],lilac:[-1.02,.36,25],pin:[-.90,.92,9]},{blue:[1.06,.90,44],lilac:[-1.03,.74,26],pin:[.92,.30,10]},{blue:[1.10,4.4,44],lilac:[-1.10,3.4,26],pin:[1.0,5.2,10]}]};
function seat(i,c=eyeAt(0)){const s=(L.tall?SEAT.small:SEAT.big)[i],o={};for(const k in s){const[x,y,r]=s[k],sx=x*W/2,sy=L.tall?L.stage.y+y*L.stage.h/2:y*H/2,p=c.un(sx,sy);o[k]=[p[0],p[1],L.tall?r*clamp(W/390,.9,1.5):r*Math.max(.7,Math.min(W/1440,H/900))]}return o}
function rollAll(i,c,T=1.35){const s=seat(i,c);for(const k in s){const[x,y,r]=s[k];calm||cur<0?ball[k].put(x,y,r):ball[k].roll(x,y,T+(k==='blue'?.15:0),r,k==='pin'?.12:0)}return s}
const gold=(x,y,r,...via)=>{const b=ball.gold;b.dip=0;if(calm){b.put(x,y,r);return}b.go(...via,{x,y,r,h:via.length?46*L.U:120*L.U,T:via.length?.34:.62,hit:()=>{P.wave(x,y,120,190*L.U,900);b.go({x,y,r,h:16*L.U,T:.20})}})};

// ---------- перелёты. Каждая сцена собирается по-своему
const R=Math.random,H0=()=>Math.max(L.U,.62);
const MOVE={
  hop:(o={})=>(i,f)=>({type:1,at:(o.at||0)+(o.by?o.by(f.x[i],f.y[i],i)*(o.span??.22):0)+R()*(o.rnd??.07),T:(o.T||.56)+R()*.14,H:((o.H||52)+R()*46)*H0()}),
  rain:()=>(i,f)=>({type:2,at:.05+R()*.75+.22*smooth(-H/2,H/2,f.y[i]),T:1.15+R()*.25,H:900+R()*500,a:(R()-.5)*150,b:(R()-.5)*130-40,from:[f.x[i],f.y[i]-20,5000]}),
  whirl:(cx,cy)=>(i,f)=>f.kind[i]===9?{type:1,at:R()*.25,T:.7,H:60*H0()}:{type:3,at:R()*.10,T:1.25+R()*.38,H:(14+R()*46)*H0(),a:cx,b:cy,c:TAU*.42+R()*1.1,d:(30+R()*90)*H0()},
  slide:()=>(i,f)=>{const z=f.zone[i];if(f.kind[i]>1)return{type:1,at:R()*.2,T:.7+R()*.2,H:60*H0()};return{type:4,at:.02+z*.085+R()*.015,T:1.18,H:(20+R()*50)*H0(),a:1.15,c:(z%2?1:-1)*W*(L.tall?1.05:.72),b:SWIPE&&way?way*(W+60):0,k0:.05,k1:.42}},
  clock:f0=>(i,f)=>{if(f.kind[i]>1)return{type:1,at:R()*.3,T:.6+R()*.2,H:50*H0()};const z=f.zone[i],d=f0.dir[z],u=((d[2]+Math.PI/2)/TAU+1)%1,g=z===f0.gold,e=8*L.U,ox=d[0]+Math.cos(d[2])*e,oy=d[1]+Math.sin(d[2])*e;return{type:1,at:.10+u*.72+R()*.06,T:.48+R()*.08,H:(70+R()*50)*H0(),ox,oy,lt:g?1.62:1.40,lT:g?.52:.34}},
  burst:(cx,cy)=>(i,f)=>{const dx=P.x[i]-cx,dy=P.y[i]-cy,l=Math.hypot(dx,dy)||1,p=(90+R()*230)*H0();if(f.kind[i]===9&&P.kind[i]===9)return{type:1,at:0,T:.5,H:0};return{type:6,at:l/2600+R()*.05,T:1.10+R()*.42,H:(130+R()*330)*H0(),a:dx/l*p,b:dy/l*p,c:.55}}
};
const place=(f,how)=>P.to(P.match(f),calm?null:how);

// ---------- расписание внутри сцены
let line=[];const at=(t,fn)=>calm?fn():line.push({t:clock+t,fn}),runLine=()=>{for(const e of line.filter(e=>e.t<=clock))e.fn();line=line.filter(e=>e.t>clock&&!e.off)};
const sweep=(t=0)=>{if(!calm)at(t,()=>{shine=0})};let shine=9;

// ---------- слова
const glue=t=>t.replace(/(^|[ \u00a0])([а-яё]{1,2}) (?=\S)/gi,'$1$2\u00a0');
function words(el,text){el.innerHTML='';let n=0;for(const w of glue(text).split(' ')){const o=document.createElement('span'),i=document.createElement('i');o.className='w';o.style.setProperty('--i',n++);i.textContent=w;o.append(i);el.append(o,' ')}}
function retell(el,text){if(el.dataset.t===text)return;el.dataset.t=text;const s=el.closest('.sc');words(el,text);if(s.classList.contains('on')&&!calm){s.classList.remove('on');s.style.visibility='visible';void el.offsetWidth;for(const u of s.querySelectorAll('.up'))u.style.transition='none';s.classList.add('on');requestAnimationFrame(()=>{for(const u of s.querySelectorAll('.up'))u.style.transition='';s.style.visibility=''})}}
function hush(){secs.forEach((s,i)=>{s.classList.remove('on');s.inert=i!==cur})}
const speak=()=>secs[cur].classList.add('on'),word=t=>at(way&&SWIPE?Math.min(t,.44):t,speak);

// ---------- примеры работ: фотографии лежат на том же велюре, жемчуг расступается к краям
let gal=false,home=0,choice=null,topAt=0;const box=$('#works');
function shelf(){const n=W<700?2:W<1080?3:4,g=$('#shelf');if(g.children.length===n)return;const h=Array(n).fill(0),cols=h.map(()=>document.createElement('div'));
  CFG.photos.forEach((p,i)=>{const k=CFG.works.findIndex(w=>w.id===(p.work||p.id)),c=h.indexOf(Math.min(...h)),b=document.createElement('button'),m=document.createElement('img');b.type='button';b.className='shot';b.style.setProperty('--i',i);b.style.setProperty('--r',((i*37)%7-3)*.28+'deg');m.width=p.size[0];m.height=p.size[1];m.loading=i<4?'eager':'lazy';m.decoding='async';m.alt=p.alt||CFG.works[k].order;m.src=`img/${LITE?'s/':''}g/${p.id}.webp`;b.append(m);b.onclick=()=>leaveWorks(k);h[c]+=p.size[1]/p.size[0]+.04;cols[c].append(b)});g.replaceChildren(...cols)}
function openWorks(push=true){if(gal)return;gal=true;home=Math.max(0,cur);auto=tour=false;choice=null;shelf();secs.forEach(s=>{s.classList.remove('on');s.inert=true});$('main').inert=$('#nav').inert=$('header').inert=true;body.classList.add('gallery');
  if(ready){line=[];labels(false);beat=0;lift();P.hand.on=false;rollAll(WALL);const b=ball.gold,r=(L.tall?20:46)*(L.tall?1:Math.min(W/1440,H/900));look(0,1,1.1,.008);ask('gal',0,()=>{if(gal)place(form('gal',0),MOVE.burst(L.stage.x,L.stage.y))});b.go({x:-W/2+r*.6,y:H/2-r*2.4,r,h:160*H0(),T:.7});spray(WINE,L.stage.x,L.stage.y,1.0,Math.hypot(W,CH)*1.1)}
  body.dataset.tone='light';edge(WINE);box.hidden=false;void box.offsetWidth;box.classList.add('on');box.scrollTop=topAt;box.focus({preventScroll:true});if(push)try{history.pushState({works:1},'')}catch(e){}}
// выход: крестик, Esc, кнопка «назад» на телефоне или выбранная работа
function leaveWorks(k=null){if(!gal)return;choice=k;let gone=false;if(history.state?.works){try{history.back();gone=true}catch(e){}}setTimeout(shutWorks,gone?160:0)}
function shutWorks(){if(!gal)return;gal=false;topAt=box.scrollTop;body.classList.remove('gallery');box.classList.remove('on');setTimeout(()=>{if(!gal)box.hidden=true},320);$('main').inert=$('#nav').inert=$('header').inert=false;const k=choice;choice=null;if(k!==null){st.work=k;workText();got(CAKE)}
  const i=k===null?home:CAKE;if(!ready){flatShow?.(i);return}goal=i;cur=-2;pick(i)}
let flatShow=null,early=false;addEventListener('popstate',()=>{if(gal)shutWorks()});
$('#shut').onclick=()=>leaveWorks();$('#shelfOwn').onclick=()=>leaveWorks(-1);

// ---------- 0. Возраст
let ageForm=null,auto=true,autoAt=0;const SHOW=[7,18,30,5,50,3,25],showNext=()=>SHOW[(SHOW.indexOf(st.age)+1)%SHOW.length];
const ageBox=()=>({x:L.stage.x,y:L.stage.y+(L.tall?2:0),w:L.stage.w*(L.tall?.98:1),h:L.stage.h*(L.tall?.94:1)});
function ageGold(f){const r=(L.tall?25:62)*(L.tall?clamp(W/390,.9,1.4):Math.max(.7,Math.min(W/1440,H/900)));if(L.tall){const b=f.box,s=L.stage;return s.y+s.h/2-b.y1>r*2.6?[b.x1-r*1.3,b.y1+r*1.5,r]:[Math.max(-W/2+r*1.15,b.x0-r*1.15),b.y1-r*.95,r]}return[W/2*.70,H/2*.925,r]}
// Число меняется сразу, жемчуг взлетает, как только форма готова. Соседние числа складываем заранее, чтобы плюс и минус не ждали
function setAge(n,user){n=clamp(n,0,99);const same=n===st.age,up=n>=st.age?1:-1;st.age=n;if(user){auto=false;got(AGE)}ageText();if(!ready||cur!==AGE||same&&ageForm)return;
  ask('age',n,()=>{if(cur!==AGE||st.age!==n)return;fit(AGE);const f=ageForm=form('age',n),x0=f.box.x0,x1=f.box.x1,g=ageGold(f),b=ball.gold;
    place(f,MOVE.hop({by:x=>clamp((x-x0)/(x1-x0),0,1),span:.20,T:.50,H:46}));if(!calm)b.go({x:mix(b.x,g[0],.5),y:mix(b.y,g[1],.5),r:g[2],h:(L.tall?46:90)*H0(),T:.30},{x:g[0],y:g[1],r:g[2],h:14,T:.18});else b.put(...g);if(user||R()<.6)sweep(.62);
    if(!STEP&&user)ahead([[ 'age',clamp(n+up,1,99)],['age',clamp(n+up*2,1,99)],['age',clamp(n-up,1,99)],['work',st.work]])})}
function ageText(){const a=$('#age');if(document.activeElement!==a)a.value=st.age||'';a.hidden=!st.age&&document.activeElement!==a;$('#ageWord').textContent=st.age?plural(st.age,['год','года','лет']):'без цифры';$('#noAge').textContent=st.age?'Повод без цифры':'Вернуть цифру';retell($('h1'),st.age?'Торт начинается с цифры':'Торт начинается с повода');if(now().title.includes('{age}')||now().same)workText()}
// ---------- 1. Торт
let wk=null,tour=true,tourAt=0;const CUT=CFG.works.filter(w=>!w.card).length,PIN=Math.min(5,CUT);
const skin=i=>{const w=i===CAKE?now():i===ORDER?item(orderPick()):null;return w?{hex:w.velour||PINK,tone:w.light?'light':'dark',balls:w.balls}:SC[i]};
// цвет вокруг страницы: шапка браузера и то, что видно, если потянуть за край
const edge=hex=>{$('meta[name=theme-color]').content=root.style.background=hex};
// велюр, цвет слов и большие шары под сцену или торт
function dress(i,x,y,o={}){const s=skin(i),b=s.balls;spray(s.hex,x,y,o.T??1.12,o.reach||0,o.r0||0);const tone=()=>{body.dataset.tone=s.tone;edge(s.hex)};calm||!o.wait?tone():at(o.wait,tone);ball.blue.tint(b?satin(b[0]):BLUE);ball.lilac.tint(b?satin(b[1]):LILAC)}
// слова о торте k в сцене s: в настоящей или в её копии для замеров
function tellWork(s,k){const w=item(k),own=!!w.own,p=s.querySelector('.text'),t=st.age||!w.plain?w.title.replace('{age}',years(st.age)):w.plain;(s===secs[CAKE]?retell:words)(s.querySelector('h2'),t);p.textContent=own?'':st.age===w.same?.[0]?w.same[1]:w.text;p.hidden=own;s.querySelector('.own').hidden=!own}
function workText(){const own=!!now().own;tellWork(secs[CAKE],st.work);$('#ownWork').setAttribute('aria-pressed',own);$('#takeWork').textContent=own?'Дальше, к вкусу':'Хочу похожий';tiles()}
// пять работ на виду, шестая плитка открывает все. Если выбрана другая, она встаёт пятой
function tiles(){const box=$('#thumbs');if(!box.children.length){for(let i=0;i<PIN;i++){const b=document.createElement('button'),m=document.createElement('img');b.type='button';m.alt='';m.decoding='async';b.append(m);b.onclick=()=>setWork(b.k,true);box.append(b)}const more=document.createElement('button'),m=document.createElement('img'),t=document.createElement('span');more.type='button';more.className='more';m.alt='';m.src='img/t/more.webp';t.textContent='+'+(CFG.photos.length-PIN);more.setAttribute('aria-label',`Все примеры работ, ещё ${CFG.photos.length-PIN}`);more.append(m,t);more.onclick=()=>openWorks();box.append(more)}
  for(let i=0;i<PIN;i++){const b=box.children[i],k=i===PIN-1&&st.work>=PIN?st.work:i;if(b.k!==k){b.k=k;const w=CFG.works[k];b.firstChild.src=`img/t/${w.id}.webp`;b.setAttribute('aria-label',w.order)}b.setAttribute('aria-pressed',k===st.work)}}
function goldByCake(q){const r=(L.tall?19:46)*(L.tall?1:Math.min(W/1440,H/900)),p=q.c.un(L.stage.x-(L.tall?L.stage.w*.40:Math.min(W*.20,H*.36)),L.stage.y+L.stage.h*(L.tall?.36:.42));return[p[0],p[1],r]}
const turn=d=>st.work<0?(d>0?0:CFG.works.length-1):(st.work+d+CFG.works.length)%CFG.works.length;
function setWork(k,user){if(user)tour=false;if(k===st.work){if(user)got(CAKE);return}st.work=k;workText();if(user)got(CAKE);else keep();if(!ready||cur!==CAKE)return;bring(k);
  ask('work',k,()=>{if(cur!==CAKE||st.work!==k)return;fit(CAKE);const q=wk=form('work',k),s=seat(CAKE,q.c);
    look(q.a,1,1.0,.006);dress(CAKE,q.x,q.y,{T:1.0,wait:.30,reach:Math.hypot(W,CH)*1.15});drops(q.list,{delay:.34});place(q.f,MOVE.hop({by:(x,y)=>clamp(Math.hypot(x-q.x,y-q.y)/(q.r*3),0,1),span:.30,at:.10,T:.62,H:70}));for(const n in s)ball[n].roll(...s[n].slice(0,2),.9,s[n][2]);gold(...goldByCake(q));sweep(1.05);
    if(!STEP)setTimeout(()=>{if(st.work===k&&cur===CAKE)seen(CAKE)},900)})}
// ---------- 2. Вкус
let cut=null,real=false,kut=null,demo=true,realAt=0;const tasteCol=[];
function layersOf(k){if(!tasteCol[k])tasteCol[k]=flavour(k).layers.map(([name,hex,h])=>{const light=hex=>{const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return'#'+c.map(v=>Math.round(v+(255-v)*.26).toString(16).padStart(2,'0')).join('')},dark=hex=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*.80).toString(16).padStart(2,'0')).join('');return{name,h,c:paint(hex),c2:paint(light(hex)),c3:paint(dark(hex))}}),tasteCol[k].cream=paint(flavour(k).cream||'#fff6ec');return tasteCol[k]}
function slicePlan(k){if(L.corner)L.heap=[L.corner[0],L.corner[1],Math.round(L.corner[2]*.68),-1];const s=L.stage,w=L.tall?Math.min(s.w*.88,s.h*1.30):Math.min(W*.355,H*.62),h=L.tall?s.h*.60:H*.395;return{call:['slice',s.x-(L.tall?0:W*.036),s.y+(L.tall?s.h*.17:H*.070),w,h,layersOf(k)]}}
const rise=(b,o)=>MOVE.hop({by:(x,y)=>clamp((b.y1-y)/(b.y1-b.y0),0,1.2),...o});
// настоящий разрез встаёт на место жемчужного, жемчуг собирается вокруг него
function peek(on,user){if(user)demo=false;realAt=0;on=on&&!!taste().cut;const was=real,k=st.taste;real=on;peekText();if(cur!==TASTE||!ready)return;labels(false);if(on)fetchPics(taste().cut);
  ask(on?'cut':'slice',k,()=>{if(cur!==TASTE||st.taste!==k||real!==on)return;fit(TASTE);
    if(on){const q=kut=form('cut',k);rollAll(ASIDE,q.c,1.0);look(q.a,1,1.1,.008);drops(q.list,{delay:.30});place(q.f,MOVE.hop({by:(x,y)=>clamp(Math.hypot(x-q.x,y-q.y)/(q.r*3),0,1),span:.26,at:.04,T:.66,H:90}));gold(...goldByCake(q));sweep(1.1);at(1.15,()=>labels(true))}
    else{lift();rollAll(TASTE,undefined,1.0);look(0,1,1.0,-.008);cut=form('slice',k);place(cut,rise(cut.box,{span:.36,at:was?.12:0,T:.60,H:80,rnd:.09}));gold(...goldOnTop());sweep(1.05);at(.85,()=>labels(true))}})}
const peekText=()=>{const e=$('#peek');e.hidden=!taste().cut;e.textContent=real?'Показать слои':'Показать настоящий разрез'};
function goldOnTop(){const r=(L.tall?21:42)*(L.tall?1:Math.max(.7,Math.min(W/1440,H/900)));const t=cut.tops[2];return[t[0],t[1]-t[2]*.55-r*.45,r]}
function tellTaste(s,k){const t=flavour(k),own=!!t.own;(s===secs[TASTE]?retell:words)(s.querySelector('h2'),t.name);s.querySelector('.text').textContent=own?'':t.text;s.querySelector('.line').hidden=own;s.querySelector('.own').hidden=!own;s.querySelector('.line .link').hidden=!t.cut}
function tasteText(){const own=!!taste().own;tellTaste(secs[TASTE],st.taste);peekText();$('#ownFlavour').setAttribute('aria-pressed',own);$('#takeTaste').textContent=own?'Дальше, к гостям':'Беру этот вкус';$$('#tastes button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===st.taste)})}
function labels(on){const el=$('#layers');el.classList.toggle('on',on&&!L.tall&&H>=520);if(!on)return;el.innerHTML='';if(real&&kut){const m=kut.list[0],x0=m.sx-m.ax*m.wd,y0=m.sy-m.ay*m.h0,x1=x0+m.wd+20;for(const[i,[v,u,t]]of(taste().cut.marks||[]).entries()){const s=document.createElement('span'),a=x0+u*m.wd;s.textContent=t;s.className='far';s.style.cssText=`left:${a}px;top:${y0+v*m.h0}px;width:${Math.min(W/2-a-10,x1-a+225)}px;--w:${x1-a}px;transition-delay:${i*.09}s`;el.append(s)}void el.offsetWidth;for(const s of el.children)s.classList.add('in');return}const l=layersOf(st.taste);l.forEach((q,i)=>{const s=document.createElement('span');s.textContent=q.name;const e=cut.edge,n=l.length,top=(e[i]+e[i+1])/2+(i===n-2?(e[n-2]-e[n-1])*.20:0);s.style.left=cut.box.x1+16+'px';s.style.width=Math.min(210,W/2-cut.box.x1-26)+'px';s.style.top=top+'px';s.style.transitionDelay=i*.09+'s';el.append(s)});void el.offsetWidth;for(const s of el.children)s.classList.add('in')}
function setTaste(k,user){if(user){demo=false;got(TASTE)}if(k===st.taste&&cut)return;st.taste=k;const back=real&&!flavour(k).cut;if(back)real=false;tasteText();keep();if(!ready||cur!==TASTE)return;if(real)return peek(true);realAt=0;$('#layers').classList.remove('on');
  ask('slice',k,()=>{if(cur!==TASTE||st.taste!==k||real)return;if(back){lift();rollAll(TASTE,undefined,.9);look(0,1,.9)}fit(TASTE);cut=form('slice',k);place(cut,rise(cut.box,{span:.40,T:.46,H:44,rnd:.09}));at(.5,()=>labels(true));
    const g=goldOnTop();if(calm)ball.gold.put(...g);else ball.gold.go({x:g[0],y:g[1],r:g[2],h:150*H0(),T:.86,hit:q=>{P.wave(g[0],g[1],110,170*L.U,900);q.go({x:g[0],y:g[1],r:g[2],h:18,T:.2})}});sweep(.95)})}
// ---------- 3. Гости
let cake3=null,pieT=false,pieOn=false,pieAt=-9;
function piePlan(g){const s=L.stage,R0=L.tall?Math.min(s.h*.47,s.w*.43):Math.min(H*.35,W*.235);return{call:['pie',s.x+(L.tall?0:W*.004),s.y+(L.tall?6:H*.018),R0*(L.tall?.88+.12*smooth(4,34,g):.76+.24*smooth(4,34,g)),g]}}
let shown=0;function guestText(){const g=st.guests,t=`${guestsOf(g)}, значит ${kilos(g)}`,el=secs[GUESTS].querySelector('h2'),k=t.split(' ');if(el.children.length===k.length)[...el.children].forEach((s,i)=>{const q=s.firstChild;if(q.textContent!==k[i])q.textContent=k[i]});else words(el,t);const r=$('#guests');r.value=g;r.style.setProperty('--v',(g-4)/56*100+'%');r.setAttribute('aria-valuetext',`${guestsOf(g)}, ${kilos(g)}`)}
function money(dt){const v=cost(st.guests);if(shown===v)return false;shown=Math.abs(v-shown)<12||!dt?v:shown+(v-shown)*(1-Math.exp(-dt*11));$('#price').textContent=rub(Math.round(shown/10)*10);return true}
function setGuests(n){n=clamp(n|0,4,60);if(n===st.guests)return;st.guests=n;guestText();got(GUESTS);pieT=true;if(!ready)money(0)}
// ползунок едет, а куски перестраиваются следом: не чаще восьми раз в секунду, форму складывает отдельный поток
function repie(){if(!pieT||pieOn||clock-pieAt<.12)return;pieT=false;if(cur!==GUESTS)return;pieOn=true;const n=st.guests;ask('pie',n,()=>{pieOn=false;pieAt=clock;if(cur!==GUESTS)return;place(cake3=form('pie',n),MOVE.hop({T:.34,H:18,rnd:.05}));const g=goldMid();if(calm)ball.gold.put(...g);else ball.gold.go({x:g[0],y:g[1],r:g[2],h:26*H0(),T:.26})})}
const goldMid=()=>{const s=L.stage;return[s.x+(L.tall?0:W*.004),s.y+(L.tall?6:H*.018),Math.max(6,cake3.rr[0]*.80)]};
// ---------- 4. Заявка: выбранный торт стоит в сердце из жемчуга
let ord=null;const TODO=['указать повод','выбрать торт','выбрать вкус','указать гостей'];
// в заявку идёт только то, что гость выбрал сам, рядом ссылки на пропущенные шаги
function summary(){const w=now(),t=taste(),el=$('#sum'),it=[years(st.age),w.own?(st.idea?`свой торт: ${short(st.idea)}`:'свой вариант торта'):w.order,t.own?(st.wish?`свой вкус: ${short(st.wish)}`:'свой вкус'):t.name.toLowerCase(),`${guestsOf(st.guests)}, ${kilos(st.guests)}, ${rub(cost(st.guests))}`].map((s,i)=>[i,chosen(i)?s:TODO[i],chosen(i)]).sort((a,b)=>b[2]-a[2]),key=it.map(q=>q[1]).join('|');
  if(el.dataset.t===key)return;el.dataset.t=key;el.innerHTML='';for(const[i,s,on]of it){const b=document.createElement('button');b.type='button';b.textContent=s;b.classList.toggle('todo',!on);b.onclick=()=>go(i);if(on)b.setAttribute('aria-label',`Изменить: ${s}`);el.append(b)}}
function letter(){const w=now(),t=taste(),no='не выбрано';return['Заявка с сайта',`Имя: ${st.who}`,`Связь: ${st.contact}`,`Повод: ${chosen(AGE)?years(st.age):no}`,`Торт: ${!chosen(CAKE)?no:w.own?`свой вариант. ${st.idea||'Опишет в переписке'}`:w.order}`,`Вкус: ${!chosen(TASTE)?no:t.own?`свой. ${st.wish||'Опишет в переписке'}`:t.name.toLowerCase()}`,`Гости: ${chosen(GUESTS)?`${st.guests}, это ${kilos(st.guests)}, по расчёту ${rub(cost(st.guests))}`:no}`].join('\n')}
let beat=0,sending=false;
function goldByHeart(q){const r=(L.tall?17:42)*(L.tall?1:Math.min(W/1440,H/900));return[...q.c.un(L.stage.x+(L.tall?L.stage.w*.36:Math.min(W*.20,H*.36)),L.stage.y+L.stage.h*(L.tall?.36:.40)),r]}
function thank(){if(!ready)return;ask('heart',0,()=>{if(cur!==ORDER||!st.sent)return;fit(ORDER);lift();rollAll(ORDER);look(0,1,1.2,.01);const b=ball.gold,s=L.stage,hx=s.x+(L.tall?0:W*.018);place(form('heart',0),MOVE.burst(s.x,s.y));gold(hx,s.y-(L.tall?6:14*L.U),(L.tall?20:44)*(L.tall?1:Math.min(W/1440,H/900)),{x:hx,y:s.y,h:210*H0(),T:.75});sweep(1.5);beat=clock+1.9})}
// CFG.bot это адрес сервера, который передаст заявку боту. Пока он пуст, честно говорим, что она никуда не ушла
async function send(e){e.preventDefault();if(sending)return;const a=$('#who'),b=$('#contact'),er=$('#err'),btn=$('#send');st.who=a.value.trim();st.contact=b.value.trim();a.classList.toggle('bad',!st.who);b.classList.toggle('bad',st.contact.length<3);
  if(!st.who){er.textContent='Напишите имя, чтобы было к кому обратиться.';a.focus();return}if(st.contact.length<3){er.textContent='Оставьте телефон или ник, иначе ответить будет некуда.';b.focus();return}er.textContent='';document.activeElement?.blur();
  if(CFG.bot){sending=btn.disabled=true;btn.textContent='Отправляю…';let ok=false;try{const{sent,got,...o}=st;ok=(await fetch(CFG.bot,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:letter(),order:o,chosen:got}),signal:AbortSignal.timeout?.(12000)})).ok}catch(q){}sending=btn.disabled=false;btn.textContent='Отправить заявку';
    if(!ok){er.textContent=`Заявка не ушла. Проверьте связь и попробуйте ещё раз или позвоните: ${CFG.phone}`;return}}
  st.sent=true;got(ORDER);$('#form').hidden=$('#sum').hidden=true;$('#done').hidden=false;$('#ring').hidden=!!CFG.bot;retell(secs[ORDER].querySelector('h2'),CFG.bot?'Заявка отправлена':'Заявка готова');
  $('#doneText').textContent=CFG.bot?`Свяжусь с вами: ${st.contact}. Обсудим дату и детали.`:`Но пока никуда не ушла: отправку в Telegram на сайте ещё не подключили. Заказать торт можно по телефону ${CFG.phone}`;thank();flatShow?.(ORDER)}
function reopen(){st.sent=false;$('#form').hidden=$('#sum').hidden=false;$('#done').hidden=true;retell(secs[ORDER].querySelector('h2'),'Заказываем торт');beat=0}

// ---------- сцены: velour, tone, наклон камеры и как собирается
const SC=[
 {hex:RED,tone:'light',enter(from){const c=rollAll(AGE),f=ageForm=form('age',st.age),g=ageGold(f);look(0,1,1.3,from===-1?0:-.012);
    if(from===-1&&!calm){P.to(f,MOVE.rain());const s=c;for(const[k,d]of[['blue',.42],['lilac',.66],['pin',.95]]){const[x,y,r]=s[k];ball[k].put(x,y,r);ball[k].z=6000;ball[k].go({x,y,r,h:0,T:.01,wait:d,z:1500},{x,y,r,h:0,T:.36,hit:b=>{cam.hit=k==='blue'?1:.4;P.wave(x,y,r*2+60,r*2.4,1300);b.go({x,y,r,h:r*.22,T:.24})}})}
      const b=ball.gold;b.put(g[0],g[1],g[2]);b.z=6000;b.go({x:g[0],y:g[1],r:g[2],h:0,T:.01,wait:1.0,z:1500},{x:g[0],y:g[1],r:g[2],T:.34,hit:()=>{cam.hit=.6;P.wave(...g.slice(0,2),190,240,1300);b.go({x:g[0],y:g[1],r:g[2],h:24,T:.26})}});sweep(1.75);word(.55)}
    else{place(f,MOVE.hop({by:(x,y)=>smooth(-H/2,H/2,y),span:.42,T:.80,H:150}));gold(...g);sweep(1.35);word(.62)}autoAt=clock+5.4}},
 {enter(){bring(st.work);const q=wk=form('work',st.work);rollAll(CAKE,q.c);look(q.a,1,1.45,.016);place(q.f,MOVE.whirl(q.x,q.y));drops(q.list,{delay:.82});gold(...goldByCake(q));word(.80);sweep(1.75);tourAt=clock+7.5}},
 {hex:SKY,tone:'dark',enter(){real=false;peekText();rollAll(TASTE);cut=form('slice',st.taste);if(taste().cut){fetchPics(taste().cut);if(demo&&!calm)realAt=clock+5.6}look(0,1,1.3,-.012);place(cut,MOVE.slide());const g=goldOnTop();ball.gold.go({x:g[0],y:g[1]-H*.30,r:g[2],h:80*H0(),T:.80},{x:g[0],y:g[1]-H*.34,r:g[2],h:0,T:.42},{x:g[0],y:g[1],r:g[2],h:120*H0(),T:.36,hit:b=>{P.wave(g[0],g[1],170,230*L.U,1100);cam.hit=.5;b.go({x:g[0],y:g[1],r:g[2],h:20,T:.22})}});if(calm)ball.gold.put(...g);word(.98);at(1.45,()=>labels(true));sweep(1.85)}},
 {hex:RED,tone:'light',enter(){rollAll(GUESTS);const f=cake3=form('pie',st.guests),g=goldMid();look(0,1,1.3,.012);place(f,MOVE.clock(f));ball.gold.go({x:g[0],y:g[1],r:g[2],h:150*H0(),T:.42,hit:()=>{P.wave(g[0],g[1],130,300*L.U,1200);ball.gold.go({x:g[0],y:g[1],r:g[2],h:16,T:.2})}});if(calm)ball.gold.put(...g);word(.66);sweep(2.0);at(2.2,()=>{if(P.busy<40)P.wave(g[0],g[1],60,200*L.U,700)})}},
 {enter(){const k=orderPick(),q=ord=form('order',k),b=ball.gold;if(k>=0)bring(k);const g=goldByHeart(q);place(q.f,MOVE.burst(b.x,b.y));rollAll(ORDER,q.c);look(q.a,1,1.4,-.012);drops(q.list,{delay:.92});gold(...g,{x:mix(b.x,g[0],.5),y:mix(b.y,g[1],.5)-H*.05,h:260*H0(),T:.80});word(.74);sweep(1.8)}}
];
// Смена сцены. Из любой в любую: новый перелёт начинается с того места, где жемчуг застали
const SPOT=[[.24,.34],[.17,.10],[-.2,-.5],[.17,0],[0,0]],need1=i=>[['age',st.age],['work',st.work],['slice',st.taste],['pie',st.guests],['order',orderPick()]][i];
// форма для сцены ещё складывается: бусы внизу отвечают сразу, жемчуг взлетит через пару кадров
function pick(i){if(!ready)return;nav();if(i===cur)return;if(cur===AGE&&auto&&!chosen(AGE)&&st.age!==SHOW[0]){st.age=SHOW[0];ageText()} // число из показа не считается выбором
  ask(...need1(i),()=>{if(goal===i&&cur!==i&&!gal)turnTo(i)})}
function turnTo(i){const from=cur,old=secs[from];way=from<0||calm?0:Math.sign(i-from);if(SWIPE){if(way){travel();aim(old,-way)}aim(secs[i],way);loose(old);secs[i].style.transform=secs[i].style.transition=''}cur=i;body.dataset.scene=i;line=[];labels(false);lift();if(st.sent&&i!==ORDER)reopen();beat=0;hush();if(from===-1&&early)secs[i].classList.add('on');
  if(i===ORDER)summary();fit(i);const s=SC[i],[x,y]=SPOT[i],g=ball.gold,first=from===-1,side=SWIPE&&way?W*1.3:0;dress(i,...(side?[way*side,L.stage.y*.5]:i===ORDER?[g.x,g.y]:[x*W,L.tall?L.stage.y:y*H]),{T:first?0:side?.98:1.12,wait:first?0:side?.34:.42,r0:side?side-W/2-20:0,reach:side?Math.hypot(side+W/2,CH*.75):i===CAKE||i===ORDER||from===CAKE||from===ORDER?Math.hypot(W,CH)*1.25:0});s.enter(from);if(calm)secs[i].classList.add('on');
  $('#book').classList.toggle('off',i===ORDER);nav();keep();if(!STEP)setTimeout(()=>{if(cur===i)seen(i)},first?2600:1100)}
// что сложить заранее, пока гость смотрит на эту сцену: сначала следующую, потом то, что можно выбрать здесь
function seen(i){const l=i<LAST?[need1(i+1)]:[];if(i===AGE)l.push(...auto?[['age',showNext()]]:[['age',st.age+1],['age',Math.max(1,st.age-1)]]);
  if(i===CAKE)for(const d of[1,-1])l.push(['work',turn(d)]);if(i===TASTE){if(taste().cut)l.push(['cut',st.taste]);CFG.tastes.forEach((t,k)=>l.push(['slice',k]))}
  if(i>0)l.push(need1(i-1));l.push(need1(ORDER));if(i===ORDER)l.push(['heart',0]);if(i===CAKE)for(let k=0;k<PIN;k++)l.push(['work',k]);ahead(l.filter(q=>q[0]!=='order'||i!==ORDER));
  bring(st.work);if(i===CAKE)for(const d of[1,-1])bring(turn(d))}

// ---------- бусы внизу
const NAMES=['Возраст','Торт','Вкус','Гости','Заявка'],VAL=[()=>years(st.age),()=>now().nav,()=>taste().nav.split(',')[0],()=>guestsOf(st.guests),null];
function buildNav(){const n=$('#nav');n.innerHTML='<svg aria-hidden="true"><path/></svg>';NAMES.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.style.setProperty('--y',sag(i)+'px');b.onclick=()=>go(i);n.append(b)});thread()}
const sag=i=>{const u=i/LAST*2-1;return(L.tall?7:9)*(1-u*u)};
function thread(){const n=$('#nav'),w=n.clientWidth,s=w/(LAST+1),y0=(L.tall?20:19);let d='';for(let i=0;i<=48;i++){const u=i/48*2-1,x=s*.5+(w-s)*i/48;d+=(i?'L':'M')+x.toFixed(1)+' '+(y0+(L.tall?7:9)*(1-u*u)).toFixed(1)}n.querySelector('path').setAttribute('d',d);[...n.querySelectorAll('button')].forEach((b,i)=>b.style.setProperty('--y',sag(i)+'px'))}
function nav(){$$('#nav button').forEach((b,i)=>{const g=chosen(i)&&VAL[i],t=g&&!L.tall&&H>=520?VAL[i]():NAMES[i];if(b.textContent!==t)b.textContent=t;b.classList.toggle('got',chosen(i));b.setAttribute('aria-label',g?`${NAMES[i]}: ${VAL[i]()}`:NAMES[i]);i===goal?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')})}

// ---------- смена сцен: колесо, палец, клавиши, бусы внизу и кнопка в каждой сцене
function go(i){i=clamp(i,0,LAST);if(i===goal&&i===cur)return;goal=i;flatShow?flatShow(i):pick(i)}
const FIELD='input:not([type=range]),textarea',typing=()=>document.activeElement?.matches(FIELD);
// Колесо мыши: щелчок, и следующая сцена. Тачпад шлёт десятки мелких толчков и потом докатывается сам, поэтому после смены ждём
// нового движения: паузы, заметно более сильного толчка или следующего щелчка мыши (они приходят одинаковыми и крупными)
const wh={at:-1e9,went:-1e9,sum:0,last:0,free:true};
addEventListener('wheel',e=>{if(gal||e.ctrlKey||cur<0||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;const f=e.target.closest?.('textarea');if(f&&f.scrollHeight>f.clientHeight+2)return;
  const d=e.deltaY*(e.deltaMode===1?34:e.deltaMode===2?H:1),a=Math.abs(d),t=performance.now(),pause=t-wh.at>140,push=a>wh.last*1.8+8,click=a>=60&&Math.abs(a-wh.last)<1,back=wh.sum*d<0;wh.at=t;wh.last=a;if(!a)return;
  if(!wh.free){if(t-wh.went<(click?560:420)||!(pause||push||click))return;wh.free=true;wh.sum=0}else if(pause||back)wh.sum=0;
  wh.sum+=d;if(Math.abs(wh.sum)<30)return;const to=clamp(goal+Math.sign(wh.sum),0,LAST);wh.sum=0;if(to===goal)return;wh.free=false;wh.went=t;auto=tour=false;if(typing())document.activeElement.blur();go(to)},{passive:true});
// Палец. Взмах вбок меняет сцену, как и бусы внизу: влево вперёд, вправо назад. Пока палец ведёт, сцена едет за ним,
// не довёл, она вернётся. Ползунок, счётчик и поля взмахом не считаются. Вверх и вниз можно водить по жемчугу
let fin=null;
addEventListener('touchstart',e=>{const t=e.touches[0];if(gal||cur<0||e.touches.length>1){drop(fin);fin=null;P.hand.on=false;return}const on=q=>!!e.target.closest(q);
  fin={x:t.clientX,y:t.clientY,at:e.timeStamp,px:t.clientX,py:t.clientY,past:[],axis:'',off:on('.range,.step,input,textarea,label')||typing(),key:on('button,a')};fin.play=!fin.off&&!fin.key;if(fin.play)poke(t,true)},{passive:true});
addEventListener('touchmove',e=>{const f=fin;if(!f)return;const t=e.touches[0],x=f.px=t.clientX,y=f.py=t.clientY,dx=x-f.x,ax=Math.abs(dx),ay=Math.abs(y-f.y);f.past.push([e.timeStamp,x]);if(f.past.length>12)f.past.shift();if(f.off)return;
  if(!f.axis&&Math.max(ax,ay)>10){f.axis=ax>ay*1.1?'x':'y';if(f.axis==='x'){P.hand.on=f.play=false;slide.hold=true;f.x+=Math.sign(dx)*10}}
  if(f.axis==='x')follow(x-f.x);else if(f.play)poke(t)},{passive:true});
// у первой и последней сцены дальше ехать некуда, там палец чувствует упор
function follow(dx){const stop=dx>0?goal===0:goal===LAST;slide.p=stop?Math.sign(dx)*24*(1-Math.exp(-Math.abs(dx)/110)):dx*.55;if(secs[cur]?.classList.contains('on')){const s=secs[cur];s.style.transition='none';s.style.transform=`translateX(${slide.p.toFixed(1)}px)`}need=true}
function drop(f){if(!f||f.axis!=='x')return;slide.hold=false;loose(secs[cur],true)}
addEventListener('touchend',e=>{const f=fin;if(e.touches.length)return;fin=null;P.hand.on=false;if(!f||f.off)return;const dx=f.px-f.x,ax=Math.abs(dx),near=f.past.find(p=>e.timeStamp-p[0]<120),v=near?(f.px-near[1])/Math.max(16,e.timeStamp-near[0]):0;
  if(f.axis==='x'){const to=clamp(goal-Math.sign(dx),0,LAST),back=v*dx<0&&Math.abs(v)>.12;if(to!==goal&&!back&&(ax>=W*.24||ax>=22&&Math.abs(v)>.22||ax>=26&&e.timeStamp-f.at<320)){const was=secs[cur];auto=tour=false;go(to);setTimeout(()=>{if(slide.hold&&!fin){slide.hold=false;slide.p=flatShow?0:slide.p;loose(was,true)}},flatShow?0:600)}else drop(f)}
  else if(f.axis==='y'&&Math.abs(f.py-f.y)>60&&e.timeStamp-f.at<600)hint()},{passive:true}); // по привычке тянут страницу вверх: подпрыгнет бусина следующего шага
addEventListener('touchcancel',()=>{drop(fin);fin=null;P.hand.on=false},{passive:true});
function hint(){const b=$$('#nav button')[Math.min(LAST,cur+1)];if(!b||calm)return;b.classList.remove('hint');void b.offsetWidth;b.classList.add('hint')}
addEventListener('focusout',()=>setTimeout(()=>{if(!typing())scrollTo(0,0)},90)); // экранная клавиатура сдвигает страницу, возвращаем

// ---------- указатель: рука, свет, след
let ptr={x:0,y:0,t:-9},trail=[],lastTrail=null;const world=(x,y)=>eye().un(x-W/2-S.cam.x,y-H/2);
function poke(e,start){const x=e.clientX,y=e.clientY,[a,b]=world(x,y),h=P.hand;ptr={x,y,t:clock};cam.tx=clamp(x/W*2-1,-1,1);cam.ty=clamp(y/H*2-1,-1,1);autoAt=Math.max(autoAt,clock+4.5);tourAt=Math.max(tourAt,clock+4.5);if(start||!h.on){h.px=a;h.py=b;lastTrail=null}h.x=a;h.y=b;h.on=!weak&&!gal;if(!lastTrail)lastTrail=[a,b];else if(Math.hypot(a-lastTrail[0],b-lastTrail[1])>3){trail.push([lastTrail[0],lastTrail[1],a,b,30*H0(),.80]);lastTrail=[a,b]}}
addEventListener('pointermove',e=>{if(e.pointerType!=='touch')poke(e)},{passive:true});
root.addEventListener('pointerleave',()=>{P.hand.on=false;cam.tx=cam.ty=0});
addEventListener('pointerdown',e=>{if(gal||e.target.closest('button,a,input,textarea,label,#nav'))return;const[x,y]=world(e.clientX,e.clientY);P.wave(x,y,210,170*H0(),950);nudge(x,y)});
// щелчок рядом с большим шаром: он подпрыгивает
function nudge(x,y){for(const b of balls)if(Math.hypot(b.x-x,b.y-y)<b.r*1.15&&!b.q.length){const o={x:b.x,y:b.y,r:b.r,z:b.z-b.r};b.go({...o,h:Math.max(26,b.r*.55),T:.42,hit:()=>{P.wave(b.x,b.y,150+b.r,b.r*3+90,1100);cam.hit=b.r/150;b.go({...o,h:b.r*.12,T:.22})}})}}

// ---------- кнопки
{const a=$('#age');a.onfocus=()=>{auto=false;a.select()};a.oninput=()=>{const v=a.value=a.value.replace(/\D/g,'').slice(0,2);if(+v>0)setAge(+v,true)};a.onblur=ageText;a.onkeydown=e=>{if(e.key==='Enter')a.blur()}}
$('#less').onclick=()=>setAge(Math.max(1,st.age-1),true);$('#more').onclick=()=>setAge(st.age+1,true);
let wasAge=7;$('#noAge').onclick=()=>{if(st.age){wasAge=st.age;setAge(0,true)}else setAge(wasAge,true)};
$('#peek').onclick=()=>peek(!real,true);$('#ownWork').onclick=()=>setWork(st.work<0?0:-1,true);$('#ownFlavour').onclick=()=>setTaste(st.taste<0?0:-1,true);
for(const[id,k]of[['#idea','idea'],['#wish','wish']])$(id).addEventListener('input',e=>{st[k]=e.target.value.trim();keep()});
$('#toWorks').onclick=$('#headWorks').onclick=()=>openWorks();
for(const[id,s]of[['#less',-1],['#more',1]]){let t;const el=$(id),stop=()=>{clearTimeout(t);clearInterval(t)};el.addEventListener('pointerdown',()=>{t=setTimeout(()=>{t=setInterval(()=>setAge(Math.max(1,st.age+s),true),170)},420)});for(const n of['pointerup','pointerleave','pointercancel'])el.addEventListener(n,stop)}
$$('.next').forEach(b=>b.onclick=e=>{if(cur<0)return;auto=tour=false;got(cur);go(cur+1);if(!e.detail)setTimeout(focusTitle,80)});
const focusTitle=()=>{const h=secs[Math.max(0,cur)].querySelector('h1,h2');h.tabIndex=-1;h.focus({preventScroll:true})};
$('#book').onclick=()=>{auto=tour=false;go(ORDER)};$('#home').onclick=()=>go(AGE);
$('#guests').addEventListener('input',e=>setGuests(+e.target.value));
$('#form').addEventListener('submit',send);$('#again').onclick=()=>{reopen();if(!ready)return;cur=-2;goal=ORDER;pick(ORDER)};
let typed='',typedAt=0;
addEventListener('keydown',e=>{if(gal){if(e.key==='Escape')leaveWorks();return}if(e.target.matches(FIELD)||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key,rng=e.target.matches('input[type=range]');
  if(cur===AGE&&/^\d$/.test(k)){if(clock-typedAt>1.1)typed='';typedAt=clock;typed=(typed+k).slice(-2);if(+typed>0)setAge(+typed,true);return}
  if(cur===AGE&&(k==='+'||k==='='||k==='-')){setAge(st.age+(k==='-'?-1:1),true);return}
  if(rng)return;if(k==='ArrowDown'||k==='ArrowRight'||k==='PageDown'||(k===' '&&e.target===body&&!e.shiftKey)){e.preventDefault();go(goal+1)}else if(k==='ArrowUp'||k==='ArrowLeft'||k==='PageUp'||(k===' '&&e.target===body)){e.preventDefault();go(goal-1)}else if(k==='Home'){e.preventDefault();go(0)}else if(k==='End'){e.preventDefault();go(LAST)}});

// ---------- жизнь в покое: кто-то подпрыгнет, кто-то блеснёт. Под галереей этого не видно, там не тратим силы
const stars=[];let idleAt=3;
function idle(dt){if(calm||gal||P.busy>30||clock<idleAt)return;idleAt=clock+1.0+R()*1.5;const vis=[];for(let i=0;i<P.n;i++)if(P.kind[i]<9&&!P.ty[i])vis.push(i);if(!vis.length)return;const pickOne=()=>vis[R()*vis.length|0];
  if(R()<.30){const i=pickOne();P.vb[i]=150+R()*90}for(let k=0;k<2;k++){let i=pickOne();for(let t=0;t<9&&P.col[i*6+3]<.5;t++)i=pickOne();if(stars.length<9)stars.push({i,t:-R()*.4,T:.55+R()*.5,s:.35+R()*.65})}}
function starRows(dt){const o=[];for(const s of stars){s.t+=dt;if(s.t<0)continue;const i=s.i,r=P.r[i],k=S.key,a=S.cam.a,V=[0,Math.sin(a),Math.cos(a)],h=[k[0]+V[0],k[1]+V[1],k[2]+V[2]],l=Math.hypot(...h),v=Math.sin(Math.min(1,s.t/s.T)*Math.PI)*s.s;o.push(P.x[i]+h[0]/l*r*.9,P.y[i]+h[1]/l*r*.9,P.z[i]+P.zb[i]+h[2]/l*r,v)}for(let k=stars.length;k--;)if(stars[k].t>=stars[k].T)stars.splice(k,1);return o}

// ---------- кадр
let data=new Float32Array(0),keys=new Float64Array(0),need=true,fadeAcc=0;
function tick(dt){clock+=dt;S.time=clock;runLine();openGate();
  if(cur===AGE&&goal===AGE&&auto&&!calm&&clock>autoAt&&!P.busy){autoAt=clock+4.4;setAge(showNext(),false);if(!STEP)setTimeout(()=>{if(cur===AGE)ahead([['age',showNext()],need1(CAKE)])},1200)}
  if(cur===CAKE&&goal===CAKE&&tour&&!calm&&clock>tourAt&&!asked.size){tourAt=clock+6.8;setWork((st.work+1)%CUT,false)}
  if(cur===TASTE&&realAt&&clock>realAt&&!asked.size)peek(true);repie();
  if(beat&&clock>beat&&!calm){const s=L.stage;beat=clock+1.25;P.wave(s.x,s.y,150,330*L.U,1500);P.wave(s.x,s.y,210,330*L.U,1500,.17);cam.hit=.5;ball.gold.go({x:ball.gold.x,y:ball.gold.y,r:ball.gold.r1,h:20*H0(),T:.26})}
  if(P.hand.on&&clock-ptr.t>1.5&&!fin)P.hand.on=false;
  let on=velour(dt);on=lens(dt)||on;on=carry(dt)||on;P.step(dt);on=on||P.busy>0;on=cakeStep(dt)||on;on=(cur===GUESTS&&money(dt))||on;
  for(const b of balls){const x=b.x,y=b.y;if(b.step(dt)){on=true;const d=Math.hypot(b.x-x,b.y-y);if(b.z<b.r*1.06&&d>.6&&d<200)trail.push([x,y,b.x,b.y,b.r*.52,.55])}}
  if(shine<1.3){shine+=dt;S.sweep=mix(-W*.95,W*.95,shine/1.15);on=true}else S.sweep=-1e5;
  if(hintAt&&clock>hintAt){hintAt=cur===AGE?clock+9:0;if(cur===AGE)hint()}
  idle(dt);if(stars.length||trail.length)on=true;if(fadeAcc>-90)on=true;return on}
function paintFrame(dt){const N=P.n+balls.length;if(data.length!==N*12){data=new Float32Array(N*12);keys=new Float64Array(N)}
  const s=Math.sin(S.cam.a),c=Math.cos(S.cam.a),yb=(CH-H/2)/Math.max(.2,S.cam.k)*1.7+400;let n=0;const zb=D*.90;for(let i=0;i<P.n;i++){if(P.y[i]>yb||P.y[i]*s+(P.z[i]+P.zb[i])*c>zb)continue;keys[n++]=Math.round((P.y[i]*s+(P.z[i]+P.zb[i])*c+20000)*16)*4096+i}
  balls.forEach((b,j)=>{if(b.y*s+b.z*c>zb)return;keys[n++]=Math.round((b.y*s+b.z*c+20000)*16)*4096+P.n+j});const K=keys.subarray(0,n).sort();
  for(let q=0;q<n;q++){const i=K[q]%4096;i<P.n?P.row(data,q*12,i):balls[i-P.n].row(data,q*12)}
  const list=cakes.filter(c=>c.al>0);for(const q of list){const d=Math.round((q.y*s+q.z*c+8+20000)*16)*4096;let a=0,b=n;while(a<b){const m=a+b>>1;K[m]<d?a=m+1:b=m}q.at=a}list.sort((a,b)=>a.at-b.at);
  let fade=0;if(trail.length)fadeAcc=60;if(fadeAcc>-90){const v=dt*(P.busy>200?190:74);fadeAcc-=dt*30;fadeSum+=v;fade=Math.floor(fadeSum);fadeSum-=fade}
  S.trail=fadeAcc>-90;GL.draw(S,data,n,list,starRows(dt),trail,fade);trail=[]}
let fadeSum=0,prev=0,hintAt=7;
// Видеокарта отстаёт: сначала меньше точек, потом без перелётов. Судим не по среднему, а по доле опоздавших кадров
const lag=[];let was=null,fixed=false;function pace(raw){if(raw>1.5)return;lag.push(raw);if(lag.length>40)lag.shift();const last=lag.slice(-6),bad=last.length>5&&last.filter(v=>v>.085).length>4,avg=lag.reduce((a,b)=>a+b,0)/lag.length;
  if(bad){lag.length=0;if(dpr>.65){dpr=.6;GL.resize(W,CH,dpr);need=true}else if(!weak){weak=calm=P.still=true;line=[];P.hand.on=false;P.waves=[];relay(cur);const s=skin(cur);body.dataset.tone=s.tone;vel.base=lin(s.hex);vel.fr=[];shine=9;speak();need=true}}
  else if(lag.length>=40){if(was){if(avg>was.avg*.88){dpr=was.dpr;fixed=true;GL.resize(W,CH,dpr);need=true}was=null}else if(!fixed&&dpr>.9&&(avg>.026||lag.filter(v=>v>.0255).length>13)){was={avg,dpr};dpr=Math.max(.85,dpr*.78);GL.resize(W,CH,dpr);need=true}lag.length=0}}
let drew=false;
function frame(t){requestAnimationFrame(frame);if(!ready||!GL.ok)return;const raw=(t-prev)/1000;prev=t;if(document.hidden)return;if(drew)pace(raw);const dt=Math.min(raw,.045),on=tick(dt);drew=on||need||GL.dirty;if(drew){need=GL.dirty=false;paintFrame(dt)}}

// ---------- запуск
function settle(){store.clear();layout();GL.resize(W,CH,dpr);thread();if(cur<0)return;relay(cur);need=true} // после смены размера всё встаёт на новые места без перелёта
// собирает сцену i сразу на месте
function relay(i){const stand=f=>P.to(P.match(f)),here=q=>{cakes=q.list.map(p=>({...p,al:1,z:0,sq:1,t:9,T:.4,out:0,hit:1}));for(const p of cakes)if(!GL.tex[p.img]?.t)p.t=0};cakes=[];if(i===ORDER)summary();if(i===CAKE||i===ORDER)bring(i===CAKE?st.work:orderPick());fit(i);let c=eyeAt(0),g=null;cam.a1=0;
  const cake=(q,to)=>{c=q.c;cam.a1=q.a;stand(q.f);here(q);g=to(q)};
  if(i===AGE){stand(ageForm=form('age',st.age));g=ageGold(ageForm)}
  if(i===CAKE)cake(wk=form('work',st.work),goldByCake);
  if(i===TASTE){if(real)cake(kut=form('cut',st.taste),goldByCake);else{stand(cut=form('slice',st.taste));g=goldOnTop()}labels(true)}
  if(i===GUESTS){stand(cake3=form('pie',st.guests));g=goldMid()}
  if(i===ORDER){if(st.sent){stand(form('heart',0));g=[L.stage.x+(L.tall?0:W*.018),L.stage.y-(L.tall?6:14*L.U),(L.tall?20:44)*(L.tall?1:Math.min(W/1440,H/900))]}else cake(ord=form('order',orderPick()),goldByHeart)}
  const s=seat(i===TASTE&&real?ASIDE:i,c);for(const k in s)ball[k].put(...s[k]);if(g)ball.gold.put(...g);cam.t=1;cam.a=cam.a1;cam.k=cam.k1=1}
function fill(){for(const e of $$('[data-cfg]'))e.textContent=CFG[e.dataset.cfg];for(const a of $$('[data-tel]')){a.href='tel:'+CFG.phone.replace(/[^\d+]/g,'');a.setAttribute('aria-label',`Позвонить и сделать заказ: ${CFG.phone}`)}$('#grams').textContent=CFG.grams;$('#priceNote').textContent=`${rub(CFG.price)} за килограмм${CFG.sample?', цена для примера':''}`;
  $$('.words').forEach(e=>{const t=e.textContent;e.dataset.t=t;words(e,t)});$$('.sc').forEach(s=>s.querySelectorAll('.up').forEach((e,i)=>e.style.setProperty('--n',i)));
  CFG.tastes.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',t.name);for(const[c,v]of[['long',t.name],['short',t.nav[0].toUpperCase()+t.nav.slice(1)]]){const q=document.createElement('span');q.className=c;q.textContent=v;b.append(q)}b.style.setProperty('--dot',t.dot);b.onclick=()=>setTaste(i,true);$('#tastes').append(b)});
  $('#idea').value=st.idea;$('#wish').value=st.wish;$('#who').value=st.who;$('#contact').value=st.contact;for(const[id,k]of[['#who','who'],['#contact','contact']])$(id).addEventListener('input',e=>{st[k]=e.target.value;$('#err').textContent='';e.target.classList.remove('bad')});
  ageText();workText();tasteText();guestText();summary();shown=cost(st.guests);$('#price').textContent=rub(shown)}
const HASH=['age','cake','taste','guests','order'],soon=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
// начинаем, когда страница догрузилась и кадры пошли ровно, но не позже чем через 0,6 секунды
const steady=()=>new Promise(done=>{const t0=performance.now();let p=t0,n=0;const f=t=>{n=t-p<40?n+1:0;p=t;if(n>4||t-t0>600)done();else requestAnimationFrame(f)};requestAnimationFrame(f)});
async function start(d){recall(d||{});fill();if(chosen(AGE))auto=false;if(chosen(CAKE))tour=false;P.still=calm;P.init(root.clientWidth<700?1350:1700);hire(P.n);
  // пока видеокарта собирает программы, докачиваются шрифт и велюр
  const font=soon(Promise.all([document.fonts.load('700 40px Rubik','Торт'),document.fonts.load('400 17px Rubik','Торт')]).catch(()=>{}),2500),cloth=GL.load('velour',`img/${LITE?'s/':''}velour.webp`,{mask:true}).catch(()=>{});
  if(!await GL.init())return flat();await Promise.all([font,cloth]);if(!GL.tex.velour)return flat();if(!GL.tex.velour.t)GL.put('velour');
  layout();GL.resize(W,CH,dpr);lw=W;lh=H;buildNav();P.to(hidden());velour(0);const i=HASH.indexOf(location.hash.slice(1));ready=true;goal=clamp(d?.v===2&&d.cur>0?d.cur:Math.max(0,i),0,LAST);
  if(!STEP)await Promise.all([GL.warm(S),soon(new Promise(r=>ask(...need1(goal),r)),1500)]);if(!STEP&&!calm)await steady();
  // страница грузилась долго, и слова первой сцены уже на виду: не прячем их, чтобы показать ещё раз
  early=goal===AGE&&+getComputedStyle(secs[AGE]).opacity>.05;if(early)secs[AGE].classList.add('on');body.classList.add('go');if(cur<0)pick(goal);if(location.hash==='#works')setTimeout(()=>openWorks(false),500);if(!STEP)setTimeout(()=>bring(st.work),300);else bring(st.work);
  if(/[?&](step|dev)/.test(location.search))Object.assign(window,{go,P,st,S,L,cam,setWork,setTaste,setGuests,setAge,openWorks,leaveWorks,form,has,peek,relay:()=>{settle();need=true},cakes:()=>cakes,CFG,GLtex:k=>GL.tex[k]?.t,scene:()=>({cur,goal,busy:P.busy,clock,U:L.U,awake:P.awake,L,W,H,dpr,weak,smith:!!smith,left:tasks.length+(task?1:0),kept:store.size})});
  if(STEP)window.step=(ms,draw=true)=>{for(let t=0;t<ms;t+=1000/60)need=tick(1/60)||need;if(draw)paintFrame(1/60)};else requestAnimationFrame(t=>{prev=t;frame(t)})}
function hidden(){const f=P.form();for(let i=0;i<P.n;i++){f.x[i]=(Math.random()-.5)*W;f.y[i]=CH+300;f.z[i]=P.r[i]}return f}
let rs=0,lw=0,lh=0;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{if(!ready||cur<0)return;const w=root.clientWidth,h=$('#app').clientHeight;if(gal){W=w;shelf();return}if(typing()||(w===lw&&Math.abs(h-lh)<2))return;lw=w;lh=h;settle()},120)});
addEventListener('hashchange',()=>{const i=HASH.indexOf(location.hash.slice(1));if(i>=0)go(i)});
// без WebGL: те же шаги на спокойном фоне, вместо жемчуга крупная цифра и фото
function flat(){smith?.terminate();smith=null;body.classList.add('flat','go');W=root.clientWidth;H=$('#app').clientHeight;L.tall=W/H<.95;L.U=1;buildNav();const pic=document.createElement('div');pic.className='flatpic';pic.setAttribute('aria-hidden','true');$('#app').prepend(pic);
  const photo=k=>{if(k<0){pic.textContent='♥';return}const m=new Image,w=item(k);m.src=CFG.photos.some(p=>p.id===w.id)?`img/g/${w.id}.webp`:`img/${w.parts[0].img}.webp`;m.className='print';pic.append(m)};
  flatShow=i=>{if(cur!==i&&st.sent&&i!==ORDER)reopen();cur=goal=i;body.dataset.scene=i;summary();fit(i);hush();secs[i].classList.add('on');const s=skin(i);body.dataset.tone=s.tone;body.style.setProperty('--flat',s.hex);nav();$('#book').classList.toggle('off',i===ORDER);pic.innerHTML='';
    if(i===CAKE)photo(st.work);else if(i===ORDER)photo(st.sent?-1:orderPick());else if(i===TASTE){const c=document.createElement('div');c.className='flatcut';for(const[,hex,h]of[...taste().layers].reverse()){const e=document.createElement('i');e.style.cssText=`background:${hex};flex:${h}`;c.append(e)}pic.append(c)}else pic.textContent=i===AGE?st.age||'♥':st.guests};
  const again=()=>flatShow(cur);document.addEventListener('click',e=>{if(!gal&&e.target.closest('#less,#more,#noAge,#thumbs button,#ownWork,#ownFlavour,#tastes button,#again'))setTimeout(again,30)});$('#guests').addEventListener('input',again);addEventListener('resize',()=>{W=root.clientWidth;H=$('#app').clientHeight;L.tall=W/H<.95;thread();again()});
  const i=HASH.indexOf(location.hash.slice(1));flatShow(Math.max(0,i));setInterval(()=>{clock=performance.now()/1000},100)}
const h=window.claude?.hot;h?.ready?h.ready(start):start(h?.data);
}
