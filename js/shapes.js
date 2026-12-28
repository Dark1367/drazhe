'use strict';
// Формы, в которые складывается жемчуг. L: размеры экрана и сцены, всё в пикселях от центра экрана.
const Shapes={
  // цифры на сотню пикселей: площадь, отступ слева, ширина. По ним число подбирает размер, чтобы жемчуга хватило
  glyphs:Object.fromEntries([[3147,5,60],[1957,1,46],[2939,4,60],[2861,3,62],[2725,3,65],[2998,3,61],[2767,3,62],[2120,3,54],[3223,4,61],[2724,3,60]].map(([area,l,w],i)=>[i,{area,l,w}])),
  // раскладка строки цифр
  line(text,w,h,room,gap=7){const it=[];let x=0,area=0;for(const ch of text){const q=this.glyphs[ch];it.push({ch,x:x-q.l});x+=q.w+gap;area+=q.area}
    const W=x-gap,k=Math.min(w/W,h/72,Math.sqrt(room/area));return{it,k,w:W*k,h:71*k,area:area*k*k}},
  digits(L,text,cx,cy,w,h,{room=P.unit*L.U*L.U*.98,seed=3,upper=.30,strays=90,heap=true,gap,keep}={}){
    const t=this.line(text,w,h,room,gap),f=P.form(),R=rng(seed+text.length*31+(parseInt(text)||0)),x0=cx-t.w/2,y1=cy+t.h/2,s=2.7*Math.max(L.U,.62);
    const F=new Field(x0-6,y1-t.h-8,x0+t.w+6,y1+8,s).draw(g=>{for(const q of t.it)digit(g,q.ch,x0+q.x*t.k,y1,t.k/10)});
    // в тонкую цифру крупные шары не кладём, иначе она теряет очертания
    const fat=t.k*22*.20,big=P.order.filter(i=>P.r[i]>fat),fit=P.order.filter(i=>P.r[i]<=fat),a=pack(F,P.r,fit,f,R,{gap:.22*L.U}),nu=Math.min(a.rest.length,Math.round(a.done.length*upper)),mid=this.spread(a.rest,nu,R),left=[...pile(F,P.r,a.done,mid.take,f,R,P.grid,{depth:Math.min(7*L.U,t.k*4)}),...big];
    f.box={x0,y0:y1-t.h,x1:x0+t.w,y1};f.k=t.k;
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
    const P0=kind==='contour'&&o.poly,m=kind==='heart'?r*o.wide*1.25:r+b*3+34*U,box=P0?[Math.min(...P0.map(p=>p[0]))-b-g0-6*U,Math.min(...P0.map(p=>p[1]))-b-g0-6*U,Math.max(...P0.map(p=>p[0]))+b+g0+6*U,Math.max(...P0.map(p=>p[1]))+b+g0+6*U]:[x-m,y-m,x+m,y+m],F=new Field(...box,s);
    const tri=(a,n)=>Math.abs((a/TAU*n+100)%1*2-1),at=(a,d)=>[x+Math.cos(a)*d,y+Math.sin(a)*d];
    F.draw(g=>{const path=q=>{g.beginPath();q.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()},disc=(p,d)=>{g.beginPath();g.arc(p[0],p[1],d,0,TAU);g.fill()},star=w=>{const q=[];for(let i=0;i<540;i++){const a=i/540*TAU;q.push(at(a,r+g0+w(a)))}path(q);g.fill()},cut=f=>{g.globalCompositeOperation='destination-out';f();g.globalCompositeOperation='source-over'},hole=()=>cut(()=>disc([x,y],r+g0));g.lineJoin=g.lineCap='round';
      switch(kind){
        case'heart':{const w=r*o.wide;heart(g,x,y+w*.10,w,w*1.06);g.fill();hole();if(o.poly)cut(()=>{path(o.poly);g.fill();g.lineWidth=2*g0;g.stroke()});break}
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
  aside(L,keep,strays){const f=P.form(),R=rng(77);this.finish(L,f,P.order.slice(),R,{strays,heap:true,keep});return f},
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
  heartForm(L,cx,cy,w){const f=P.form(),R=rng(31),s=2.8*Math.max(L.U,.62),F=new Field(cx-w*.6,cy-w*.6,cx+w*.6,cy+w*.6,s).draw(g=>{heart(g,cx,cy,w/2,w*.52);g.fill()});
    const a=pack(F,P.r,P.order,f,R,{gap:.22*L.U}),nu=Math.min(a.rest.length,Math.round(a.done.length*.34)),mid=this.spread(a.rest,nu,R),left=pile(F,P.r,a.done,mid.take,f,R,P.grid,{depth:7*L.U});for(let i=0;i<P.n;i++)if(f.kind[i]<2){const q=R();f.c[i]=q<.40?ROSE:q<.82?WHITE:q<.93?GOLD:SILVER}f.box={x0:cx-w*.53,x1:cx+w*.53,y0:cy-w*.50,y1:cy+w*.52};
    this.finish(L,f,[...left,...mid.rest].sort((p,q)=>p-q),R,{strays:80,heap:true});return f}
};
// сердце полушириной a и полувысотой b вокруг точки
function heart(g,x,y,a,b){const X=v=>x+v*a,Y=v=>y+v*b;g.beginPath();g.moveTo(X(0),Y(-.52));g.bezierCurveTo(X(.12),Y(-.92),X(.52),Y(-1.0),X(.72),Y(-.92));g.bezierCurveTo(X(1.08),Y(-.78),X(1.10),Y(-.28),X(.86),Y(.10));g.bezierCurveTo(X(.62),Y(.46),X(.22),Y(.74),X(0),Y(1));g.bezierCurveTo(X(-.22),Y(.74),X(-.62),Y(.46),X(-.86),Y(.10));g.bezierCurveTo(X(-1.10),Y(-.28),X(-1.08),Y(-.78),X(-.72),Y(-.92));g.bezierCurveTo(X(-.52),Y(-1.0),X(-.12),Y(-.92),X(0),Y(-.52));g.closePath()}
// цифры Rubik ExtraBold: точки в тысячных долях кегля, y вниз
const DIGITS=['M349 10Q275 10 220 -10Q165 -30 128 -65Q92 -100 72 -148Q52 -195 48 -250Q47 -277 46 -314Q46 -351 46 -388Q47 -426 48 -454Q52 -508 73 -555Q93 -602 131 -636Q168 -671 223 -690Q277 -710 349 -710Q420 -710 474 -690Q529 -671 566 -636Q604 -602 625 -555Q645 -508 649 -454Q651 -426 651 -388Q651 -351 651 -314Q651 -277 649 -250Q645 -195 626 -148Q606 -100 569 -65Q532 -30 477 -10Q422 10 349 10ZM349 -160Q389 -160 407 -187Q424 -213 426 -255Q428 -284 428 -318Q428 -352 428 -386Q428 -421 426 -448Q424 -488 407 -514Q390 -541 349 -542Q308 -541 291 -514Q274 -488 272 -448Q271 -421 270 -386Q270 -352 270 -318Q271 -284 272 -255Q274 -213 291 -187Q309 -160 349 -160Z',
'M278 0Q267 0 259 -8Q252 -15 252 -26L252 -466L127 -370Q117 -364 108 -366Q98 -368 90 -378L17 -473Q12 -482 13 -493Q15 -504 25 -510L261 -693Q266 -697 271 -699Q276 -700 283 -700L440 -700Q451 -700 459 -692Q466 -685 466 -674L466 -26Q466 -15 459 -8Q451 0 440 0Z',
'M64 0Q53 0 46 -8Q38 -15 38 -26L38 -113Q38 -120 42 -136Q45 -152 63 -165L121 -220Q213 -288 274 -336Q335 -383 365 -418Q396 -453 396 -483Q396 -507 384 -524Q373 -542 339 -542Q314 -542 299 -531Q284 -520 276 -504Q268 -488 265 -474Q261 -460 251 -455Q241 -450 228 -450L72 -450Q62 -450 56 -457Q50 -463 50 -472Q51 -525 72 -568Q94 -612 132 -645Q170 -678 223 -695Q275 -713 338 -713Q426 -713 489 -686Q552 -659 586 -610Q620 -561 620 -493Q620 -441 596 -396Q572 -352 528 -311Q484 -270 424 -227L375 -179L609 -179Q620 -179 628 -171Q635 -163 635 -152L635 -26Q635 -15 628 -8Q620 0 609 0Z',
'M336 10Q253 10 194 -10Q136 -30 99 -60Q63 -91 46 -126Q28 -160 28 -191Q28 -200 34 -206Q40 -212 49 -212L215 -212Q228 -212 235 -208Q242 -204 248 -195Q255 -183 267 -175Q279 -166 296 -162Q313 -159 337 -159Q380 -159 402 -178Q424 -198 424 -230Q424 -262 402 -277Q380 -291 339 -291L221 -291Q210 -291 203 -299Q195 -307 195 -317L195 -386Q195 -400 201 -409Q206 -419 213 -423L364 -530L94 -530Q83 -530 76 -538Q68 -546 68 -556L68 -674Q68 -685 76 -692Q83 -700 94 -700L580 -700Q591 -700 599 -692Q606 -685 606 -674L606 -568Q606 -555 601 -546Q596 -536 589 -532L454 -422L458 -420Q511 -410 554 -386Q597 -363 622 -321Q647 -279 647 -215Q647 -147 607 -96Q566 -46 496 -18Q426 10 336 10Z',
'M384 0Q373 0 366 -8Q358 -15 358 -26L358 -125L53 -125Q42 -125 35 -132Q27 -140 27 -151L27 -270Q27 -281 31 -288Q34 -296 38 -301L325 -683Q339 -700 362 -700L539 -700Q550 -700 557 -692Q565 -685 565 -674L565 -301L653 -301Q665 -301 672 -293Q679 -286 679 -275L679 -151Q679 -140 672 -132Q664 -125 653 -125L565 -125L565 -26Q565 -15 557 -8Q550 0 539 0ZM227 -292L364 -292L364 -482Z',
'M332 12Q232 12 165 -19Q98 -49 64 -98Q30 -148 28 -205Q28 -214 34 -220Q41 -226 50 -226L217 -226Q232 -226 240 -221Q248 -215 251 -209Q261 -192 272 -181Q283 -169 298 -164Q313 -158 333 -158Q355 -158 374 -168Q393 -177 404 -196Q416 -214 416 -241Q416 -264 406 -282Q395 -299 377 -310Q358 -321 333 -321Q313 -321 301 -317Q288 -312 280 -306Q272 -300 265 -295Q259 -291 251 -291L86 -291Q77 -291 70 -297Q64 -304 64 -313L102 -668Q104 -684 114 -692Q125 -700 138 -700L562 -700Q573 -700 581 -692Q588 -685 588 -674L588 -556Q588 -546 581 -538Q573 -530 562 -530L271 -530L261 -430Q286 -447 314 -456Q343 -464 394 -464Q440 -464 484 -448Q528 -431 562 -401Q597 -370 617 -328Q637 -286 637 -235Q637 -167 602 -111Q566 -55 499 -22Q431 12 332 12Z',
'M340 10Q249 10 178 -21Q108 -52 67 -110Q27 -167 27 -245Q27 -276 37 -308Q47 -340 62 -368Q77 -397 92 -420Q107 -442 117 -455L287 -680Q291 -685 300 -692Q309 -700 324 -700L491 -700Q500 -700 506 -694Q513 -687 513 -678Q513 -674 511 -670Q510 -667 508 -665L378 -490Q382 -490 387 -491Q392 -491 396 -491Q437 -489 481 -471Q525 -454 562 -423Q600 -393 623 -349Q647 -305 647 -249Q647 -177 608 -118Q570 -59 501 -24Q432 10 340 10ZM338 -160Q362 -160 382 -170Q403 -179 415 -199Q428 -218 428 -246Q428 -273 416 -292Q403 -311 383 -321Q363 -331 338 -331Q314 -331 293 -321Q272 -311 260 -292Q248 -273 248 -246Q248 -218 260 -199Q273 -179 293 -170Q314 -160 338 -160Z',
'M138 0Q129 0 122 -6Q116 -13 116 -22Q116 -27 118 -31L342 -522L54 -522Q43 -522 36 -530Q28 -537 28 -548L28 -674Q28 -685 36 -692Q43 -700 54 -700L547 -700Q558 -700 566 -692Q573 -685 573 -674L573 -564Q573 -548 569 -536Q566 -525 561 -515L336 -23Q333 -18 325 -9Q316 0 298 0Z',
'M346 10Q265 10 207 -8Q149 -27 112 -58Q75 -90 58 -130Q40 -170 40 -214Q40 -267 67 -308Q93 -348 132 -371Q100 -394 83 -428Q66 -462 66 -505Q66 -559 94 -606Q122 -653 184 -681Q246 -710 346 -710Q447 -710 508 -682Q569 -653 597 -607Q625 -561 625 -506Q625 -463 609 -429Q593 -395 560 -371Q603 -350 629 -308Q654 -265 654 -212Q654 -154 622 -104Q590 -53 522 -21Q454 10 346 10ZM346 -138Q372 -138 393 -147Q414 -156 426 -173Q438 -190 438 -213Q438 -237 426 -254Q414 -271 393 -280Q372 -289 346 -289Q321 -289 300 -280Q279 -271 267 -254Q255 -237 255 -213Q255 -190 267 -173Q279 -156 300 -147Q321 -138 346 -138ZM346 -427Q371 -428 389 -436Q408 -445 418 -460Q429 -475 429 -494Q429 -514 418 -529Q408 -544 390 -553Q371 -561 346 -561Q322 -561 304 -553Q285 -544 275 -529Q265 -514 265 -494Q265 -475 275 -460Q285 -445 304 -436Q322 -427 346 -427Z',
'M166 0Q157 0 151 -6Q144 -13 144 -22Q144 -27 146 -30Q148 -33 149 -35L285 -219Q275 -217 266 -218Q226 -221 183 -238Q141 -255 105 -284Q69 -314 47 -357Q25 -400 25 -455Q25 -504 44 -550Q63 -596 101 -632Q139 -668 195 -689Q252 -710 326 -710Q401 -710 458 -692Q516 -673 555 -640Q594 -606 615 -561Q635 -516 635 -463Q635 -416 617 -374Q599 -333 572 -295Q545 -257 516 -218L371 -20Q367 -15 358 -8Q350 0 333 0ZM329 -371Q354 -371 372 -381Q391 -391 402 -410Q413 -429 413 -455Q413 -482 402 -501Q391 -520 372 -530Q353 -540 329 -540Q304 -540 285 -530Q266 -520 255 -501Q244 -482 244 -455Q244 -429 255 -410Q266 -391 285 -381Q304 -371 329 -371Z'].map(t=>t.match(/[MLQZ][^MLQZ]*/g).map(c=>[c[0],...c.slice(1).trim().split(' ').map(Number)]));
function digit(g,ch,x,y,k){g.beginPath();for(const[c,a,b,p,q]of DIGITS[ch])c==='M'?g.moveTo(x+a*k,y+b*k):c==='L'?g.lineTo(x+a*k,y+b*k):c==='Q'?g.quadraticCurveTo(x+a*k,y+b*k,x+p*k,y+q*k):g.closePath();g.fill()}
