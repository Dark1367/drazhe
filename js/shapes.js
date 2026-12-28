'use strict';
// Формы, в которые складывается жемчуг. L: размеры экрана и сцены, всё в пикселях от центра экрана.
const Shapes={
  cap:null,
  // площадь цифр шрифта, чтобы число всегда хватало чем засыпать
  glyphs(){if(this.cap)return this.cap;const c={},cv=document.createElement('canvas');cv.width=120;cv.height=120;const g=cv.getContext('2d',{willReadFrequently:true});g.font='800 100px Rubik, sans-serif';g.textBaseline='alphabetic';
    for(const ch of'0123456789'){g.clearRect(0,0,120,120);g.fillText(ch,20,95);const a=g.getImageData(0,0,120,120).data;let n=0,x0=120,x1=0,y0=120,y1=0;for(let k=3,i=0;k<a.length;k+=4,i++)if(a[k]>127){n++;const x=i%120,y=i/120|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}c[ch]={area:n,l:x0-20,w:x1-x0+1,up:95-y0,h:y1-y0+1}}
    return this.cap=c},
  // раскладка строки цифр: точка между ними остаётся золотому шару
  line(text,w,h,room,gap=7,dot=26){const G=this.glyphs(),it=[];let x=0,area=0;for(const ch of text){if(ch==='.'){it.push({ch,x:x+dot/2-gap*.2});x+=dot+gap*.6;continue}const q=G[ch];it.push({ch,x:x-q.l});x+=q.w+gap;area+=q.area}
    const W=x-gap,k=Math.min(w/W,h/72,Math.sqrt(room/area));return{it,k,w:W*k,h:71*k,area:area*k*k}},
  digits(L,text,cx,cy,w,h,{room=P.unit*L.U*L.U*.98,seed=3,upper=.30,strays=90,heap=true,gap,dot,keep}={}){
    const t=this.line(text,w,h,room,gap,dot),f=P.form(),R=rng(seed+text.length*31+(parseInt(text)||0)),x0=cx-t.w/2,y1=cy+t.h/2,s=2.7*Math.max(L.U,.62);
    const F=new Field(x0-6,y1-t.h-8,x0+t.w+6,y1+8,s).draw(g=>{g.font=`800 ${100*t.k}px Rubik, sans-serif`;g.textBaseline='alphabetic';for(const q of t.it)if(q.ch!=='.')g.fillText(q.ch,x0+q.x*t.k,y1)});
    // в тонкую цифру крупные шары не кладём, иначе она теряет очертания
    const fat=t.k*22*.20,big=P.order.filter(i=>P.r[i]>fat),fit=P.order.filter(i=>P.r[i]<=fat),a=pack(F,P.r,fit,f,R,{gap:.22*L.U}),nu=Math.min(a.rest.length,Math.round(a.done.length*upper)),mid=this.spread(a.rest,nu,R),left=[...pile(F,P.r,a.done,mid.take,f,R,P.grid,{depth:Math.min(7*L.U,t.k*4)}),...big];
    f.dot=t.it.filter(q=>q.ch==='.').map(q=>({x:x0+q.x*t.k,y:y1-dot*.5*t.k,r:dot*.5*t.k}))[0];f.box={x0,y0:y1-t.h,x1:x0+t.w,y1};f.k=t.k;
    this.finish(L,f,[...left,...mid.rest].sort((p,q)=>p-q),R,{strays,heap,F,keep});return f},
  // равномерно по размеру выбирает k штук
  spread(ids,k,R){const take=[],rest=[];ids.forEach((i,n)=>{(R()<(k-take.length)/Math.max(1,ids.length-n)?take:rest).push(i)});return{take,rest}},
  dist(F,x,y){const i=Math.round((x-F.x0)/F.step),j=Math.round((y-F.y0)/F.step);return i<0||j<0||i>=F.nx||j>=F.ny?-1e6:F.d[j*F.nx+i]},
  // россыпь вокруг, горка в углу, остальное уезжает за край экрана
  finish(L,f,ids,R,{strays=80,heap=true,F=null,keep=[],near=null,solid=null}={}){
    const cam=L.cam,c0=P.r[0]*2+18*L.U,g=P.grid.open(c0,-L.cw*.8,-L.H*1.4,L.cw*.8,L.H*.9);for(let i=0;i<P.n;i++)if(f.kind[i]<2)g.add(i,f.x[i],f.y[i]);
    const clear=(x,y,r,m)=>{const a=g.cx(x),b=g.cy(y);for(let j=Math.max(0,b-1);j<=Math.min(g.ny-1,b+1);j++)for(let i=Math.max(0,a-1);i<=Math.min(g.nx-1,a+1);i++)for(let k=g.head[j*g.nx+i];k>=0;k=g.next[k])if(Math.hypot(f.x[k]-x,f.y[k]-y)<P.r[k]+r+m)return false;return true};
    const zones=[...L.keep,...keep],free=(sx,sy,r)=>!zones.some(z=>sx>z[0]-r&&sx<z[2]+r&&sy>z[1]-r&&sy<z[3]+r);
    const S=L.tall?Math.round(strays*.42):strays,{take,rest}=this.spread(ids,S,R),lost=[];
    for(const i of take){const r=P.r[i];let ok=false;for(let t=0;t<40&&!ok;t++){let x,y,q;
        if(near&&R()<near.p){const a=R()*TAU,d=near.r0+(near.r1-near.r0)*R()**1.7;x=near.x+Math.cos(a)*d;y=near.y+Math.sin(a)*d*near.k;q=cam.pr(x,y)}else{q=[mix(L.sx0,L.sx1,R()),mix(L.sy0,L.sy1,R())];[x,y]=cam.un(q[0],q[1])}
        if(!free(q[0],q[1],r+8)||(solid||[]).some(b=>b.length>3?Math.abs(b[0]-x)<b[2]+r+4&&Math.abs(b[1]-y)<b[3]+r+4:Math.hypot(b[0]-x,b[1]-y)<b[2]+r+4))continue;if(clear(x,y,r,(near?6:15)*L.U)&&!(L.balls||[]).some(b=>Math.hypot(b[0]-x,b[1]-y)<b[2]*.72+r)){f.x[i]=x;f.y[i]=y;f.z[i]=r;f.kind[i]=2;g.add(i,x,y);ok=true}}if(!ok)lost.push(i)}
    let out=[...rest,...lost].sort((p,q)=>p-q);
    if(heap&&L.heap&&out.length>20){const[hx,hy,m0,dir]=L.heap,m=Math.min(out.length,m0),c=this.spread(out,m,R);let A=0;for(const i of c.take)A+=Math.PI*P.r[i]**2;const wet=(L.balls||[]).filter(b=>Math.hypot(b[0]-hx,b[1]-hy)<320*L.U),hr=Math.sqrt(4*(A*1.32+wet.reduce((q,b)=>q+b[2]*b[2]*.55,0))/Math.PI),s=3*L.U;
      const q=new Field(dir<0?hx-hr*1.15:hx-20,hy-hr*1.15,dir<0?hx+20:hx+hr*1.15,hy+20,s).by((x,y)=>{const a=Math.atan2(y-hy,x-hx);let v=hr*(1+.07*Math.sin(a*5+1)+.05*Math.sin(a*11))-Math.hypot(x-hx,y-hy);for(const b of wet)v=Math.min(v,Math.hypot(x-b[0],y-b[1])-b[2]*.42);return v});
      const a=pack(q,P.r,c.take,f,R,{gap:.4*L.U,tries:5,loose:2});for(const i of a.done)f.kind[i]=3;out=[...c.rest,...a.rest]}
    for(const i of out){const e=R(),x=mix(-L.cw*.62,L.cw*.62,e),y=cam.un(0,L.cy1+40)[1]+20+R()*160;f.x[i]=x;f.y[i]=y;f.z[i]=P.r[i];f.kind[i]=9}},
  // узор на столе вокруг торта. kind: какой рисунок, band: ширина, poly: контур, если торт не круглый
  floor(L,o){const f=P.form(),R=rng(o.seed||5),s=3*Math.max(L.U,.6),U=L.U,room=P.unit*U*U*.84;let F,b=o.band;
    // жемчуга всегда одинаково, поэтому слишком большой узор ужимаем, пока его не хватит на весь
    for(let t=0;t<4;t++){F=this.motif(o,b,U,s,rng((o.seed||5)+90));const a=F.area();if(a<=room||o.kind==='heart')break;b*=clamp(room/a*.95,.55,.95)}
    // мелкому рисунку нужен мелкий жемчуг, иначе он теряет очертания
    const fat=F.fine||1e3,big=P.order.filter(i=>P.r[i]>fat),fit=P.order.filter(i=>P.r[i]<=fat),a=pack(F,P.r,fit,f,R,{gap:.25*U,stop:P.n*.86}),nu=Math.min(a.rest.length,Math.round(a.done.length*(o.upper??.32))),mid=this.spread(a.rest,nu,R),left=[...pile(F,P.r,a.done,mid.take,f,R,P.grid,{depth:6*U}),...big];
    // часть рисунка, которой положен свой цвет: лучи, планеты, капли
    if(F.far)for(let i=0;i<P.n;i++)if(f.kind[i]<2)f.zone[i]=F.far(f.x[i],f.y[i])?1:0;
    this.finish(L,f,[...left,...mid.rest].sort((p,q)=>p-q),R,{strays:o.strays??130,heap:false,keep:o.keep,near:{x:o.x,y:o.y,r0:o.r*1.25,r1:o.r*3.4,k:1,p:.55},solid:o.solid});return f},
  motif(o,b,U,s,R){const{x,y,r,kind}=o,g0=7*U;
    if(kind==='six'){const C=o.at,m=b*2.4,x0=Math.min(...C.map(c=>c[0]-c[2]))-m,x1=Math.max(...C.map(c=>c[0]+c[2]))+m,y0=Math.min(...C.map(c=>c[1]-c[2]))-m,y1=Math.max(...C.map(c=>c[1]+c[2]))+m;
      return new Field(x0,y0,x1,y1,s).by((X,Y)=>{let v=-1e6;for(const c of C){const d=Math.hypot(X-c[0],Y-c[1]);let hit=Math.min(d-c[2]-6*U,c[2]+6*U+b-d);for(const e of C)if(e!==c)hit=Math.min(hit,Math.hypot(X-e[0],Y-e[1])-e[2]-4*U);v=Math.max(v,hit)}return v})}
    if(kind==='ring')return new Field(x-r-b-20*U,y-r-b-20*U,x+r+b+20*U,y+r+b+20*U,s).by((X,Y)=>{const d=Math.hypot(X-x,Y-y);return Math.min(d-r-g0,r+g0+b-d)});
    const P0=o.poly,m=kind==='heart'?r*o.wide*1.25:r+b*3+34*U,box=P0?[Math.min(...P0.map(p=>p[0]))-b-g0-6*U,Math.min(...P0.map(p=>p[1]))-b-g0-6*U,Math.max(...P0.map(p=>p[0]))+b+g0+6*U,Math.max(...P0.map(p=>p[1]))+b+g0+6*U]:[x-m,y-m,x+m,y+m],F=new Field(...box,s);
    const tri=(a,n)=>Math.abs((a/TAU*n+100)%1*2-1),at=(a,d)=>[x+Math.cos(a)*d,y+Math.sin(a)*d];
    F.draw(g=>{const path=q=>{g.beginPath();q.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()},disc=(p,d)=>{g.beginPath();g.arc(p[0],p[1],d,0,TAU);g.fill()},star=w=>{const q=[];for(let i=0;i<540;i++){const a=i/540*TAU;q.push(at(a,r+g0+w(a)))}path(q);g.fill()},cut=f=>{g.globalCompositeOperation='destination-out';f();g.globalCompositeOperation='source-over'},hole=()=>cut(()=>disc([x,y],r+g0));g.lineJoin=g.lineCap='round';
      switch(kind){
        case'heart':{const w=r*o.wide;heart(g,x,y+w*.10,w,w*1.06);g.fill();hole();break}
        case'contour':path(P0);g.lineWidth=2*(g0+b);g.stroke();cut(()=>{path(P0);g.fill();g.lineWidth=2*g0;g.stroke()});break;
        case'crown':star(a=>b*(.42+1.75*tri(a,14)));hole();break;
        case'fan':star(a=>b*(.50+.95*tri(a,26)));hole();break;
        case'gear':star(a=>b*(.72+1.0*clamp(.5+2.6*Math.cos(a*12),0,1)));hole();break;
        case'lace':star(a=>b*(.62+.95*Math.pow(Math.abs(Math.sin(a*8)),.75)));hole();cut(()=>{for(let i=0;i<16;i++)disc(at((i+.5)/16*TAU,r+g0+b*.82),b*.21)});break;
        case'sun':{star(()=>b*.46);hole();const n=20,d0=r+g0+b*.46+9*U;for(let i=0;i<n;i++){const a=i/n*TAU,w=TAU/n*.31,d1=d0+b*(i%2?1.05:1.75);path([at(a-w,d0),at(a-w*.72,mix(d0,d1,.55)),at(a,d1),at(a+w*.72,mix(d0,d1,.55)),at(a+w,d0)]);g.fill()}break}
        case'orbit':{[[.30,.26,.2,5.5],[1.02,.18,2.6,5.2],[1.78,.13,4.4,4.9]].forEach(([d,w,a,l])=>{g.lineWidth=b*w;g.beginPath();g.arc(x,y,r+g0+b*d,a,a+l);g.stroke()});for(const[a,d,q]of o.planets)disc(at(a,r+g0+b*d),b*q);break}
        case'hearts':{const n=11,h=(r+b)*Math.PI/n*.80;F.fine=h*.125;for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,p=at(a,r+g0+h*1.10);g.save();g.translate(...p);g.rotate(a+Math.PI/2);heart(g,0,0,h,h*1.02);g.fill();g.restore()}break}
        case'splash':{star(a=>b*(.62+.16*Math.sin(a*7)));hole();for(let i=0;i<15;i++){const a=(i+R()*.5)/15*TAU,l=b*(1.0+1.0*R()),w=b*(.13+.07*R());g.lineWidth=w*2;g.beginPath();g.moveTo(...at(a,r+g0+b*.3));g.lineTo(...at(a+.03,r+g0+l));g.stroke();disc(at(a+.03,r+g0+l),w*1.75);if(R()<.6)disc(at(a+.05,r+g0+l+b*(.45+.2*R())),w*(.9+R()*.4))}break}
        case'swirl':{const n=12;star(()=>b*.40);hole();for(let i=0;i<n;i++)for(let t=0;t<=1;t+=.02){const a=i/n*TAU+t*.50;disc(at(a,r+g0+b*.30+t*b*1.55),b*mix(.42,.10,t))}cut(()=>disc([x,y],r+g0));break}
      }
      // рядом стоят мелкие детали, под ними узора нет
      if(o.near?.length)cut(()=>{for(const q of o.near)disc([q[0],q[1]],q[2])})});
    F.far=kind==='sun'?(X,Y)=>Math.hypot(X-x,Y-y)>r+g0+b*.46+4*U:kind==='orbit'?(X,Y)=>o.planets.some(([a,d,q])=>{const p=at(a,r+g0+b*d);return Math.hypot(X-p[0],Y-p[1])<b*q+1}):kind==='splash'?(X,Y)=>Math.hypot(X-x,Y-y)>r+g0+b*.80:null;return F},
  // эскиз торта ниткой жемчуга: для своего варианта
  sketch(L,cx,cy,w){const f=P.form(),R=rng(67),U=L.U,s=2.6*Math.max(U,.62),t=clamp(w*.030,8*Math.max(U,.7),17*U),X=u=>cx+u*w,Y=v=>cy+v*w;
    const line=(g,q)=>{g.beginPath();q.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.stroke()},wave=(a,b,y,n,h)=>{const q=[];for(let i=0;i<=n*14;i++){const u=i/(n*14);q.push([a+(b-a)*u,y+h*Math.abs(Math.sin(u*n*Math.PI))])}return q};
    const F=new Field(X(-.62),Y(-.66),X(.62),Y(.56),s).draw(g=>{g.lineJoin=g.lineCap='round';g.lineWidth=t;line(g,[[-.54,.45],[.54,.45]]);line(g,[[-.42,.45],[-.42,.10],[.42,.10],[.42,.45]]);line(g,[[-.26,.10],[-.26,-.20],[.26,-.20],[.26,.10]]);line(g,wave(-.42,.42,.115,6,.075));line(g,wave(-.26,.26,-.185,4,.07));for(const u of[-.13,0,.13]){line(g,[[u,-.20],[u,-.37]]);g.beginPath();g.ellipse(X(u),Y(-.465),t*.62,t*1.05,0,0,TAU);g.fill()}for(const u of[-.28,-.14,0,.14,.28]){g.beginPath();g.arc(X(u),Y(.33),t*.70,0,TAU);g.fill()}});
    const a=pack(F,P.r,P.order.filter(i=>P.r[i]<t*.52),f,R,{gap:.2*U,edge:.96,tries:90}),big=P.order.filter(i=>P.r[i]>=t*.52);
    for(const i of a.done){const v=(f.y[i]-cy)/w;f.c[i]=v<-.39?GOLD:v>.27&&v<.40&&Math.abs(f.x[i]-cx)<w*.36?REDP:v>.105&&v<.20||v>-.19&&v<-.11?ROSE:P.sd[i]<.9?WHITE:SILVER}
    f.box={x0:X(-.56),x1:X(.56),y0:Y(-.55),y1:Y(.47)};this.finish(L,f,[...big,...a.rest].sort((p,q)=>p-q),R,{strays:90,heap:true,keep:[]});return f},
  // весь жемчуг у краёв: середина свободна под фотографии
  aside(L,keep){const f=P.form(),R=rng(77);this.finish(L,f,P.order.slice(),R,{strays:150,heap:true,keep});return f},
  // торт в разрезе: слои снизу вверх, верхний стекает потёками, на нём горки крема
  slice(L,cx,cy,w,h,layers){const f=P.form(),R=rng(11),U=L.U,s=2.7*Math.max(U,.62),x0=cx-w/2,y1=cy+h/2,sum=layers.reduce((q,l)=>q+l.h,0),edge=[0];for(const l of layers)edge.push(edge[edge.length-1]+l.h/sum*h);
    const n=layers.length,rad=Math.min(24*U,h*.09),under=edge[n-1]-edge[n-2],drip=x=>{const q=(x-x0)/w*7.6+.1,k=Math.floor(q),t=q-k,hs=Math.abs(Math.sin(k*12.9898)*43758.5453)%1;return(.30+.58*hs)*under*Math.pow(Math.max(0,Math.sin(t*Math.PI)),.62)};
    const m=5,br=w/m*.50,tops=[];for(let i=0;i<m;i++)tops.push([x0+w*(i+.5)/m,y1-h-br*.22,br*(i===2?1.05:.95)]);f.tops=tops;
    const F=new Field(x0-4,y1-h-br*1.6,x0+w+4,y1+4,s);F.by((x,y,k)=>{const up=y1-y,dx=w/2-Math.abs(x-cx);let c=-1e6;for(const t of tops)c=Math.max(c,t[2]-Math.hypot(x-t[0],(y-t[1])*1.06));if(up>h-1&&c>-2){F.zone[k]=n;return Math.min(c,up-h+3*U)}
      let q=0;for(let i=0;i<n;i++)if(up>=edge[i])q=i;const dr=edge[n-1]-drip(x);let b=edge[q],t=edge[q+1];if(up>dr){q=n-1;b=dr;t=h}else if(q===n-1)q=n-2;if(q===n-2)t=Math.min(t??h,dr);F.zone[k]=q;
      let v=Math.min(dx,up-b+.5*U,t-up+.5*U);const qx=rad*.7-dx,qy=up-(h-rad*.7);if(qx>0&&qy>0)v=Math.min(v,rad*.7-Math.hypot(qx,qy));const qb=rad*.5-up;if(qx>rad*.2&&qb>0)v=Math.min(v,rad*.5-Math.hypot(rad*.5-dx,qb));return v});
    const a=pack(F,P.r,P.order,f,R,{gap:.18*U,edge:.94,tries:90}),nu=Math.min(a.rest.length,Math.round(a.done.length*.20)),mid=this.spread(a.rest,nu,R),left=pile(F,P.r,a.done,mid.take,f,R,P.grid,{depth:5*U});
    for(let i=0;i<P.n;i++)if(f.kind[i]<2){const z=f.zone[i],q=R(),l=layers[z];f.c[i]=z===n?(q<.93?layers.cream:GOLD):q<.80?l.c:q<.93?l.c2:l.c3}
    f.edge=edge.map(e=>y1-e);f.box={x0,x1:x0+w,y0:y1-h,y1};
    this.finish(L,f,[...left,...mid.rest].sort((p,q)=>p-q),R,{strays:70,heap:true,keep:L.tall?[]:[[x0+w,y1-h-10,x0+w+215,y1+14]]});return f},
  // круг, разрезанный на порции. Возвращает и золотой кусок
  pie(L,cx,cy,R1,guests){const f=P.form(),R=rng(17+guests),U=L.U,s=2.8*Math.max(U,.62),rings=guests<=16?[guests]:guests<=36?[Math.round(guests*.36),guests-Math.round(guests*.36)]:[Math.round(guests*.17),Math.round(guests*.33),guests-Math.round(guests*.17)-Math.round(guests*.33)];
    const k=rings.length,r0=R1*(k===1?.13:k===2?.10:.08),rr=[r0];{let acc=0;for(const n of rings){acc+=n;rr.push(Math.sqrt(r0*r0+(R1*R1-r0*r0)*(k===1?1:Math.pow(acc/guests,1.0))))}}
    const gap=Math.max((k===1?5.2:k===2?4.2:3.4)*U,k===1?5.4:4.4),secs=[];rings.forEach((n,q)=>{for(let i=0;i<n;i++)secs.push({q,i,a:-Math.PI/2+(i+.5)/n*TAU,n})});
    // золотой кусок справа сверху
    let g=0,bd=9;secs.forEach((c,i)=>{if(c.q!==k-1)return;const d=Math.abs(Math.atan2(Math.sin(c.a+.95),Math.cos(c.a+.95)));if(d<bd){bd=d;g=i}});
    const start=[];secs.forEach((c,i)=>{if(c.i===0)start[c.q]=i});
    const F=new Field(cx-R1-6,cy-R1-6,cx+R1+6,cy+R1+6,s);F.by((x,y,m)=>{const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);let q=0;while(q<k-1&&d>rr[q+1])q++;const n=rings[q],a=((Math.atan2(dy,dx)+Math.PI/2)/TAU+1)%1*n,i=Math.min(n-1,Math.floor(a)),t=a-i,half=Math.min(t,1-t)*TAU/n;F.zone[m]=start[q]+i;
      return Math.min(d-rr[q]-(q?gap*.5:0),rr[q+1]-(q<k-1?gap*.5:0)-d,n>1?d*Math.sin(Math.min(half,Math.PI/2))-gap*.5:1e3)});
    // чем уже кусок, тем мельче жемчуг, иначе куски сливаются
    const slim=Math.min(...rings.map((n,q)=>Math.min(rr[q+1]-rr[q],n>1?TAU*mix(rr[q],rr[q+1],.72)/n:1e3)))-gap,fat=Math.max(slim*.27,3.6*U),fit=P.order.filter(i=>P.r[i]<=fat),big=P.order.filter(i=>P.r[i]>fat);
    const a=pack(F,P.r,fit,f,R,{gap:.22*U,edge:.92}),nu=Math.min(a.rest.length,Math.round(a.done.length*.22)),mid=this.spread(a.rest,nu,R),left=[...pile(F,P.r,a.done,mid.take,f,R,P.grid,{depth:Math.min(5*U,slim*.2)}),...big];
    const pull=k===1?46*U:R1*.115;f.dir=secs.map((c,i)=>{const gl=i===g,o=gl?pull:0;return[Math.cos(c.a)*o,Math.sin(c.a)*o,c.a,c.q]});f.gold=g;f.secs=secs;f.mid=secs[g].a;f.rr=rr;
    for(let i=0;i<P.n;i++)if(f.kind[i]<2){const z=f.zone[i],c=secs[z],q=R(),odd=(c.i+c.q)%2;f.x[i]+=f.dir[z][0];f.y[i]+=f.dir[z][1];f.c[i]=z===g?(q<.90?GOLD:q<.95?WHITE:SILVER):odd?(q<.76?ROSE:q<.88?GOLD:q<.95?WHITE:SILVER):(q<.80?WHITE:q<.90?GOLD:q<.95?ROSE:SILVER)}
    this.finish(L,f,[...left,...mid.rest].sort((p,q)=>p-q),R,{strays:70,heap:true,keep:[[cx-R1*1.2+0,cy-R1*1.2,cx+R1*1.2,cy+R1*1.2]]});return f},
  // занятые лунки засыпаны, свободные пустые
  cells(L,cells,Rc,depth){const f=P.form(),R=rng(23),U=L.U,n=cells.length,by=cells.map(()=>[]);P.order.forEach((i,k)=>{if(n)by[k%n].push(i)});const rest=[];
    const looks=[[WHITE,ROSE,.62],[SILVER,WHITE,.78],[ROSE,WHITE,.80],[WHITE,GOLD,.80],[SILVER,ROSE,.86],[WHITE,WHITE,.9],[ROSE,GOLD,.82]];
    cells.forEach((c,k)=>{const F=new Field(c.x-Rc,c.y-Rc,c.x+Rc,c.y+Rc,2.2*Math.max(U,.6)).by((x,y)=>Rc*.86-Math.hypot(x-c.x,y-c.y)),from=(c.k*7)%4,ids=by[k].slice(from),a=pack(F,P.r,ids,f,R,{gap:.3*U,edge:1,tries:60,stop:c.max||16});rest.push(...by[k].slice(0,from),...a.rest);
      const l=looks[c.k*5%looks.length];for(const i of a.done){const d=Math.hypot(f.x[i]-c.x,f.y[i]-c.y)/Rc;f.z[i]=P.r[i]-depth*(1-d*d)*.55;f.zone[i]=k;const q=R();f.c[i]=q<l[2]?l[0]:q<.95?l[1]:GOLD}});
    this.finish(L,f,(n?rest:P.order.slice()).sort((p,q)=>p-q),R,{strays:0,heap:true});return f},
  // дата цифрами и нити жемчуга под ней, как на борту торта
  date(L,text,cx,cy,w,h,o){const f=this.digits(L,text,cx,cy,w,h,{strays:0,heap:false,upper:.16,gap:8,dot:24,room:P.unit*L.U*L.U*.66,seed:29});return this.strings(L,f,o)},
  strings(L,f,{x0,x1,y,sag,n,rows}){const U=L.U,R=rng(41),free=[];for(let i=0;i<P.n;i++)if(f.kind[i]>1)free.push(i);free.sort((a,b)=>a-b);const big=free.filter(i=>P.r1[i]>4.4&&P.r1[i]<9.5);let p=0;const w=(x1-x0)/n;
    for(let q=0;q<rows;q++){const col=[WHITE,ROSE,GOLD][q%3],pick=big.slice(p).sort((a,b)=>P.r1[b]-P.r1[a]);for(let k=0;k<n;k++){const a=x0+w*k,S=sag*(1-q*.30),Y=y,step=t=>[a+w*t,Y+S*4*t*(1-t)];let t=0,last=null;while(t<=1&&pick.length){const i=pick.shift(),r=P.r[i];p++;const[x,yy]=step(t);if(last&&Math.hypot(x-last[0],yy-last[1])<last[2]+r-.3){let g=0;while(t<=1&&g++<60){t+=.006;const[X,Z]=step(t);if(Math.hypot(X-last[0],Z-last[1])>=last[2]+r-.2)break}}if(t>1){pick.unshift(i);p--;break}const[X,Z]=step(t);f.x[i]=X;f.y[i]=Z;f.z[i]=r;f.kind[i]=1;f.zone[i]=200+q;f.c[i]=(k+q)%2&&q!==2?WHITE:col;last=[X,Z,r]}}}
    const rest=[];for(let i=0;i<P.n;i++)if(f.kind[i]>1)rest.push(i);this.finish(L,f,rest,R,{strays:46,heap:true});return f},
  heartForm(L,cx,cy,w){const f=P.form(),R=rng(31),s=2.8*Math.max(L.U,.62),F=new Field(cx-w*.6,cy-w*.6,cx+w*.6,cy+w*.6,s).draw(g=>{heart(g,cx,cy,w/2,w*.52);g.fill()});
    const a=pack(F,P.r,P.order,f,R,{gap:.22*L.U}),nu=Math.min(a.rest.length,Math.round(a.done.length*.34)),mid=this.spread(a.rest,nu,R),left=pile(F,P.r,a.done,mid.take,f,R,P.grid,{depth:7*L.U});for(let i=0;i<P.n;i++)if(f.kind[i]<2){const q=R();f.c[i]=q<.40?ROSE:q<.82?WHITE:q<.93?GOLD:SILVER}f.box={x0:cx-w*.53,x1:cx+w*.53,y0:cy-w*.50,y1:cy+w*.52};
    this.finish(L,f,[...left,...mid.rest].sort((p,q)=>p-q),R,{strays:80,heap:true});return f}
};
// сердце полушириной a и полувысотой b вокруг точки
function heart(g,x,y,a,b){const X=v=>x+v*a,Y=v=>y+v*b;g.beginPath();g.moveTo(X(0),Y(-.52));g.bezierCurveTo(X(.12),Y(-.92),X(.52),Y(-1.0),X(.72),Y(-.92));g.bezierCurveTo(X(1.08),Y(-.78),X(1.10),Y(-.28),X(.86),Y(.10));g.bezierCurveTo(X(.62),Y(.46),X(.22),Y(.74),X(0),Y(1));g.bezierCurveTo(X(-.22),Y(.74),X(-.62),Y(.46),X(-.86),Y(.10));g.bezierCurveTo(X(-1.10),Y(-.28),X(-1.08),Y(-.78),X(-.72),Y(-.92));g.bezierCurveTo(X(-.52),Y(-1.0),X(-.12),Y(-.92),X(0),Y(-.52));g.closePath()}
