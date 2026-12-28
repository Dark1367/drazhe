'use strict';
// Жемчуг: перелёты между сценами и живое поведение на столе.
const lin=h=>[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
// цвет, металл, шероховатость, перламутр
const PAL=[['#fff3ea',0,.08,1],['#ffb0ba',0,.09,1],['#e9ecf2',1,.05,0],['#f3bd58',1,.07,0],['#c80d20',0,.07,.35],['#7ea2d6',.62,.34,.5],['#e6a6d3',.55,.34,.6],['#f0b64f',.96,.17,0]].map(([h,m,r,l])=>({rgb:lin(h),m,r,l}));
const WHITE=0,ROSE=1,SILVER=2,GOLD=3,REDP=4,BLUE=5,LILAC=6,SATIN=7,OWN=65535;
const paint=(hex,m=0,r=.09,l=.8)=>PAL.push({rgb:lin(hex),m,r,l})-1;
const outBack=(t,s=1.35)=>1+(s+1)*(t-1)**3+s*(t-1)**2,inOut=t=>t*t*(3-2*t);

const P={
  n:0,U:1,time:0,still:false,hand:{x:0,y:0,px:0,py:0,on:false,r:27},solids:[],waves:[],busy:0,awake:0,
  init(n,seed=7){const R=rng(seed);this.n=n;for(const k of['x','y','z','r','hx','hy','hz','sx','sy','sz','ex','ey','t0','T','H','a','b','c','d','ox','oy','lt','lT','zb','vb','ht','k0','k1','gl','sd'])this[k]=new Float32Array(n);
    this.ty=new Uint8Array(n);this.go=new Uint8Array(n);this.aw=new Uint8Array(n);this.own=new Uint8Array(n);this.zone=new Uint8Array(n);this.kind=new Uint8Array(n).fill(9);
    this.col=new Float32Array(n*6);this.c0=new Float32Array(n*6);this.c1=new Float32Array(n*6);this.r1=new Float32Array(n);
    // калибры, как в пакетиках с посыпкой: мелких больше всего
    const S=[[.07,12.8,10],[.15,10,7.6],[.25,7.6,5.2],[.33,5.2,3.5],[.20,3.5,2.4]];for(let i=0;i<n;i++){let u=(i+.5)/n,r=2.4;for(const[w,a,b]of S){if(u<w){r=mix(a,b,u/w);break}u-=w}this.r1[i]=r;const q=R();this.own[i]=q<.59?WHITE:q<.80?ROSE:q<.89?SILVER:GOLD;this.sd[i]=R();this.setCol(this.col,i,PAL[this.own[i]])}
    this.grid=new Grid(n);this.c1.set(this.col);this.order=Array.from({length:n},(_,i)=>i);this.unit=this.r1.reduce((s,r)=>s+Math.PI*r*r,0)},
  scale(U){this.U=U;for(let i=0;i<this.n;i++)this.r[i]=this.r1[i]*U;this.hand.r=27*Math.max(U,.8)},
  setCol(A,i,p){const k=i*6;A[k]=p.rgb[0];A[k+1]=p.rgb[1];A[k+2]=p.rgb[2];A[k+3]=p.m;A[k+4]=p.r;A[k+5]=p.l},
  form(){const n=this.n;return{x:new Float32Array(n),y:new Float32Array(n),z:new Float32Array(n),c:new Uint16Array(n).fill(OWN),zone:new Uint8Array(n),kind:new Uint8Array(n).fill(9)}},
  // Места раздаём внутри групп близкого размера: сначала каждая берёт ближайшее, потом соседи меняются, если так ближе обоим
  match(f){const n=this.n,W=22,X=this.x,Y=this.y,fx=f.x,fy=f.y,to=new Int32Array(n),used=new Uint8Array(n),D=(i,j)=>{const u=X[i]-fx[j],v=Y[i]-fy[j];return Math.sqrt(u*u+v*v)};
    for(let s=0;s<n;s+=W){const e=Math.min(n,s+W);for(let i=s;i<e;i++){let b=-1,bd=1e18;for(let j=s;j<e;j++)if(!used[j]){const u=X[i]-fx[j],v=Y[i]-fy[j],d=u*u+v*v;if(d<bd){bd=d;b=j}}used[b]=1;to[i]=b}
      for(let p=0;p<2;p++)for(let i=s;i<e;i++)for(let k=i+1;k<e;k++){const a=to[i],b=to[k];if(D(i,b)+D(k,a)<D(i,a)+D(k,b)-.5){to[i]=b;to[k]=a}}}
    const g={...f,x:new Float32Array(n),y:new Float32Array(n),z:new Float32Array(n),c:new Uint16Array(n),zone:new Uint8Array(n),kind:new Uint8Array(n)};
    for(let i=0;i<n;i++){const j=to[i];g.x[i]=fx[j];g.y[i]=fy[j];g.z[i]=f.z[j]+(f.kind[j]===0?this.r[i]-this.r[j]:0);g.c[i]=f.c[j];g.zone[i]=f.zone[j];g.kind[i]=f.kind[j]}return g},
  // Назначает перелёт. how(i,f) возвращает {type,at,T,...}; без how всё встаёт на место сразу
  to(f,how){const now=this.time;for(let i=0;i<this.n;i++){this.hx[i]=f.x[i];this.hy[i]=f.y[i];this.hz[i]=f.z[i];this.zone[i]=f.zone[i];this.kind[i]=f.kind[i];this.aw[i]=0;
      const p=PAL[f.c[i]===OWN?this.own[i]:f.c[i]];this.setCol(this.c1,i,p);
      if(!how){this.x[i]=f.x[i];this.y[i]=f.y[i];this.z[i]=f.z[i];this.ty[i]=0;for(let k=i*6;k<i*6+6;k++)this.col[k]=this.c1[k];continue}
      const m=how(i,f);this.ty[i]=m.type;this.t0[i]=now+m.at;this.T[i]=m.T;this.H[i]=m.H||0;this.a[i]=m.a||0;this.b[i]=m.b||0;this.c[i]=m.c||0;this.d[i]=m.d||0;this.go[i]=0;
      this.ox[i]=m.ox||0;this.oy[i]=m.oy||0;this.lt[i]=m.lt?now+m.lt:0;this.lT[i]=m.lT||.4;this.ex[i]=f.x[i]-this.ox[i];this.ey[i]=f.y[i]-this.oy[i];this.k0[i]=m.k0??.15;this.k1[i]=m.k1??.75;
      if(m.from){this.x[i]=m.from[0];this.y[i]=m.from[1];this.z[i]=m.from[2]}}
    this.busy=1},
  wave(x,y,A,L=260,v=900,delay=0){if(this.still)return;this.waves.push({x,y,A,L,v,t:-delay})},
  fly(i,now){const t=(now-this.t0[i])/this.T[i];if(t<0)return;
    if(!this.go[i]){this.go[i]=1;this.sx[i]=this.x[i];this.sy[i]=this.y[i];this.sz[i]=this.z[i];this.c0.set(this.col.subarray(i*6,i*6+6),i*6);
      if(this.ty[i]===3){let q=Math.atan2(this.sy[i]-this.b[i],this.sx[i]-this.a[i]),e=Math.atan2(this.ey[i]-this.b[i],this.ex[i]-this.a[i]);while(e<q+this.c[i])e+=TAU;this.c[i]=q;this.lT[i]=e}}
    const sx=this.sx[i],sy=this.sy[i],sz=this.sz[i],ex=this.ex[i],ey=this.ey[i],ez=this.hz[i],H=this.H[i],a=this.a[i],b=this.b[i],c=this.c[i],d=this.d[i],u1=Math.min(t,1);let x=ex,y=ey,z=ez;
    if(t<1)switch(this.ty[i]){
      case 1:{const L=.76; // прыжок с отскоком
        if(t<L){const u=t/L,s=.95*u;x=mix(sx,ex,s);y=mix(sy,ey,s);z=mix(sz,ez,u)+4*H*u*(1-u)}else{const u=(t-L)/(1-L),s=1-.05*(1-u)*(1-u);x=mix(sx,ex,s);y=mix(sy,ey,s);z=ez+Math.min(H*.13,16)*4*u*(1-u)}break}
      case 2:{const u=Math.min(1,t/.60);if(t<.60)z=ez+H*(1-u*u);else if(t<.84){const q=(t-.60)/.24;z=ez+Math.min(70,H*.07)*4*q*(1-q)}else{const q=(t-.84)/.16;z=ez+Math.min(16,H*.015)*4*q*(1-q)}
        const s=1-(1-t)**2.4;x=mix(ex+a,ex,s);y=mix(ey+b,ey,s);break}
      case 3:{const e=inOut(t),q=mix(c,this.lT[i],mix(e,1-(1-t)**2.2,.35)),r0=Math.hypot(sx-a,sy-b),r1=Math.hypot(ex-a,ey-b),r=mix(r0,r1,e)+d*Math.sin(Math.PI*t);x=a+Math.cos(q)*r;y=b+Math.sin(q)*r;z=mix(sz,ez,e)+H*Math.sin(Math.PI*t)**2;break}
      case 4:{const A=.46,B=.40,s=inOut(Math.min(1,t/A)),q=t<B?0:outBack(Math.min(1,(t-B)/(1-B)*1.12),a),off=c*(1-q);x=mix(sx,ex+off,s);y=mix(sy,ey,s);z=mix(sz,ez,s)+H*4*s*(1-s)+(t>B?10*this.U*(1-smooth(.62,.80,t)):10*this.U*s);break}
      case 5:{const N=d; // через горлышко a,b
        if(t<N){const u=t/N,e=u**1.55,k=1-e,mx=mix(sx,a,.72),my=b-(150+60*this.sd[i])*this.U;x=k*k*sx+2*k*e*mx+e*e*a;y=k*k*sy+2*k*e*my+e*e*b;z=mix(sz,ez+H,Math.min(1,e*1.6))}
        else{const u=(t-N)/(1-N),f=Math.min(1,u/.86),q=.30*f+.70*f*f;x=mix(a,ex,inOut(f));y=mix(b,ey,q);z=mix(ez+H,ez,f)+(u>.86?7*this.U*Math.sin(Math.PI*(u-.86)/.14):0)}break}
      case 6:{const L=.80;if(t<L){const u=t/L,e=1-(1-u)**1.5,k=1-e,p1=k*k*k,p2=3*k*k*e,p3=3*k*e*e,p4=e*e*e;x=p1*sx+p2*(sx+a)+p3*(ex+a*c)+p4*ex;y=p1*sy+p2*(sy+b)+p3*(ey+b*c)+p4*ey;z=mix(sz,ez,u)+4*H*u*(1-u)}
        else{const u=(t-L)/(1-L);z=ez+Math.min(26,H*.07)*4*u*(1-u)}break}}
    const lt=this.lt[i];let done=t>=1;if(lt&&this.ty[i]!==3){const q=now<lt?0:outBack(Math.min(1,(now-lt)/this.lT[i]),1.1);x+=this.ox[i]*q;y+=this.oy[i]*q;done=done&&now>=lt+this.lT[i]}
    this.x[i]=x;this.y[i]=y;this.z[i]=z;const k=clamp((u1-this.k0[i])/Math.max(.001,this.k1[i]-this.k0[i]),0,1);for(let q=i*6,j=0;j<6;j++)this.col[q+j]=mix(this.c0[q+j],this.c1[q+j],k);
    if(done){this.ty[i]=0;this.x[i]=this.hx[i];this.y[i]=this.hy[i];this.z[i]=ez;for(let q=i*6;q<i*6+6;q++)this.col[q]=this.c1[q]}},
  step(dt){const now=this.time+=dt,n=this.n,U=this.U;let busy=0;
    for(let i=0;i<n;i++)if(this.ty[i]){this.fly(i,now);busy++}
    // волны по столу
    for(const w of this.waves){const a=Math.max(0,w.t)*w.v;w.t+=dt;const b=Math.max(0,w.t)*w.v;if(b>a)for(let i=0;i<n;i++){const dx=this.x[i]-w.x,dy=this.y[i]-w.y,d=Math.sqrt(dx*dx+dy*dy);if(d>=a&&d<b)this.vb[i]=Math.max(this.vb[i],w.A*Math.exp(-d/w.L)*(.55+.9*this.sd[i]))}}
    if(this.waves.length)this.waves=this.waves.filter(w=>w.t*w.v<w.L*5);busy+=this.waves.length;
    const G=2700*Math.max(U,.7);for(let i=0;i<n;i++)if(this.vb[i]||this.zb[i]){this.zb[i]+=this.vb[i]*dt-G*dt*dt*.5;this.vb[i]-=G*dt;if(this.zb[i]<=0){this.zb[i]=0;const v=-this.vb[i]*.36;this.vb[i]=v>55?v:0}else busy++}
    for(let i=0;i<n;i++)if(this.gl[i]>0){this.gl[i]=Math.max(0,this.gl[i]-dt*2.2);busy++}
    busy+=this.push(dt,now);this.busy=busy},
  // рука раздвигает жемчуг, он откатывается и потом возвращается
  push(dt,now){const h=this.hand,n=this.n,{x,y,z,r,hx,hy,hz,ty,aw,ht}=this;let any=0;
    if(h.on){const L=Math.hypot(h.x-h.px,h.y-h.py),m=Math.min(9,Math.ceil(L/(h.r*.5))+1);for(let s=1;s<=m;s++){const X=mix(h.px,h.x,s/m),Y=mix(h.py,h.y,s/m);for(let i=0;i<n;i++){if(ty[i])continue;const dx=x[i]-X,dy=y[i]-Y,q=h.r+r[i],d2=dx*dx+dy*dy;if(d2<q*q){const d=Math.sqrt(d2)||.01,o=q-d;x[i]+=dx/d*o;y[i]+=dy/d*o;aw[i]=1;ht[i]=now}}}h.px=h.x;h.py=h.y}
    for(let i=0;i<n;i++)if(aw[i]){any++;break}if(!any){this.awake=0;return 0}
    const C=this.r[0]*2+1,g=this.grid.open(C,-1100*this.U-400,-800*this.U-300,1100*this.U+400,800*this.U+300);for(let i=0;i<n;i++)if(!ty[i]&&this.kind[i]<9)g.add(i,x[i],y[i]);
    // домой, чем дольше не трогали, тем увереннее
    let live=0;for(let i=0;i<n;i++)if(aw[i]){live++;const q=now-ht[i],k=1-Math.exp(-dt*mix(1.5,7.5,smooth(.05,1.1,q)));let dx=(hx[i]-x[i])*k,dy=(hy[i]-y[i])*k;const d=Math.hypot(dx,dy),mx=560*this.U*dt;if(d>mx){dx*=mx/d;dy*=mx/d}x[i]+=dx;y[i]+=dy;
      const far=Math.hypot(hx[i]-x[i],hy[i]-y[i]),fl=far<r[i]*1.1?hz[i]:Math.min(hz[i],r[i]);z[i]+=(fl-z[i])*(1-Math.exp(-dt*16));if(far<.35&&q>.12&&Math.abs(z[i]-hz[i])<.4){x[i]=hx[i];y[i]=hy[i];z[i]=hz[i];aw[i]=0}}
    for(let it=0;it<3;it++)for(let i=0;i<n;i++)if(aw[i]){const calm=smooth(.5,1.5,now-ht[i]);if(calm>=1)continue;const A=g.cx(x[i]),B=g.cy(y[i]);
      for(let v=B>0?B-1:0;v<=B+1&&v<g.ny;v++)for(let u=A>0?A-1:0;u<=A+1&&u<g.nx;u++)for(let j=g.head[v*g.nx+u];j>=0;j=g.next[j]){if(j===i)continue;const dz=z[i]-z[j],m=r[i]+r[j],q=m*m-dz*dz;if(q<=0)continue;const dx=x[i]-x[j],dy=y[i]-y[j],d2=dx*dx+dy*dy;if(d2>=q||d2<1e-6)continue;const d=Math.sqrt(d2),o=(Math.sqrt(q)-d)*(1-calm);if(o<.12)continue;
        if(!aw[j]){if(o>.7){aw[j]=1;ht[j]=ht[i]-.05}else{x[i]+=dx/d*o*.8;y[i]+=dy/d*o*.8;continue}}const wi=r[j]*r[j]/(r[i]*r[i]+r[j]*r[j]);x[i]+=dx/d*o*wi;y[i]+=dy/d*o*wi;x[j]-=dx/d*o*(1-wi);y[j]-=dy/d*o*(1-wi)}}
    for(let i=0;i<n;i++)if(aw[i]){if(h.on){const dx=x[i]-h.x,dy=y[i]-h.y,q=h.r+r[i],d2=dx*dx+dy*dy;if(d2<q*q){const d=Math.sqrt(d2)||.01;x[i]+=dx/d*(q-d);y[i]+=dy/d*(q-d);ht[i]=now}}for(const s of this.solids){const dx=x[i]-s.x,dy=y[i]-s.y;if(s.h){const p=s.w+r[i]-Math.abs(dx),q=s.h+r[i]-Math.abs(dy);if(p>0&&q>0){if(p<q)x[i]+=dx<0?-p:p;else y[i]+=dy<0?-q:q}continue}const q=s.r+r[i],d=Math.hypot(dx,dy);if(d<q&&d>0){x[i]+=dx/d*(q-d);y[i]+=dy/d*(q-d)}}}
    this.awake=live;return live},
  // строка данных для видеокарты
  row(A,o,i){const k=i*6,c=this.col;A[o]=this.x[i];A[o+1]=this.y[i];A[o+2]=this.z[i]+this.zb[i];A[o+3]=this.r[i];A[o+4]=c[k];A[o+5]=c[k+1];A[o+6]=c[k+2];A[o+7]=c[k+3];A[o+8]=c[k+4];A[o+9]=c[k+5];A[o+10]=this.gl[i];A[o+11]=this.sd[i]}
};

// Большие шары: золотой ведёт гостя по сценам, остальные украшают углы
class Ball{
  constructor(r,c){this.r=this.r0=r;this.c=c;this.x=this.y=0;this.z=r;this.q=[];this.glow=0;this.was=c;this.dye=1}
  // новый цвет проступает за полсекунды
  tint(c){if(c===this.c)return;this.was=this.dye>.5?this.c:this.was;this.c=c;this.dye=P.still?1:0}
  put(x,y,r=this.r){this.x=x;this.y=y;this.r=this.r1=r;this.z=r+(this.dip||0);this.q=[]}
  // hops: [{x,y,h,T,r,wait}]
  go(...hops){if(P.still){const h=hops[hops.length-1];this.put(h.x,h.y,h.r??this.r);this.z=this.r+(h.z||0);return this}this.q=hops.map(h=>({...h}));return this}
  // катится по столу
  roll(x,y,T=1.1,r=this.r1||this.r,wait=0){return this.go({x,y,h:0,T,r,wait,roll:1})}
  step(dt){const h=this.q[0],dye=this.dye<1;if(dye)this.dye=Math.min(1,this.dye+dt/.6);if(this.glow>0)this.glow=Math.max(0,this.glow-dt*1.8);if(!h)return this.glow>0||dye;
    if(h.wait>0){h.wait-=dt;return true}if(h.t===undefined){h.t=0;h.x0=this.x;h.y0=this.y;h.z0=this.z;h.r0=this.r;h.r??=this.r}
    h.t=Math.min(1,h.t+dt/h.T);const u=h.t,s=h.roll?inOut(u):h.ease?inOut(u):u,r=mix(h.r0,h.r,inOut(u)),z1=h.r+(h.z||0);this.x=mix(h.x0,h.x,s);this.y=mix(h.y0,h.y,s);this.r=this.r1=r;this.z=mix(h.z0,z1,h.hold?inOut(u):u)+4*(h.h||0)*u*(1-u);
    if(u>=1){this.z=z1;this.q.shift();if(h.hit)h.hit(this)}return true}
  row(A,o){const p=PAL[this.c],w=PAL[this.was],k=this.dye,m=(a,b)=>a+(b-a)*k;A[o]=this.x;A[o+1]=this.y;A[o+2]=this.z;A[o+3]=this.r;A[o+4]=m(w.rgb[0],p.rgb[0]);A[o+5]=m(w.rgb[1],p.rgb[1]);A[o+6]=m(w.rgb[2],p.rgb[2]);A[o+7]=m(w.m,p.m);A[o+8]=m(w.r,p.r);A[o+9]=m(w.l,p.l);A[o+10]=this.glow*.25;A[o+11]=.5}
}
